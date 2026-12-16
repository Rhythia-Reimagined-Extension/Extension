// =============================================
// Reimagined for Rhythia — Exodus clan list and clan page
// =============================================
// /clans (Rhythia's clan leaderboard) and /clans/:id (one clan: members, scores, friends and rivals).

var RhythiaX = RhythiaX || {};

(function () {
'use strict';
const K = () => RhythiaX.ExodusKit;
const {failure, SITE, Data, esc, cssUrl, fmt, pct, REDUCED, ago, fullDate, diff, MODES, mods, flag, av, accTxt, shell, pager: pageNumbers, morph} = RhythiaX.ExodusKit;

/* ════════════════════ Clans ════════════════════ */
const CLAN_SORTS = [['trophies', 'Trophies'], ['avg-rp', 'Avg RP'], ['total-rp', 'Total RP']];
const TROPHY_TIP = '<b>Trophies</b><small>Ranked maps where this clan holds #1 in this mode. Only players active in the last 30 days count.</small>';
const TROPHY = '<svg class="v-trico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v2h3v3a4 4 0 0 1-4 4h-.3A5 5 0 0 1 13 14.9V18h3v3H8v-3h3v-3.1A5 5 0 0 1 8.3 12H8a4 4 0 0 1-4-4V5h3V3Zm0 4H6v1a2 2 0 0 0 1 1.7V7Zm10 0v2.7A2 2 0 0 0 18 8V7h-1Z"/></svg>';
const parseMode = v => (v === 'spin' || v === 'vr' ? v : 'normal');
// Rhythia leaves a clan's average RP out until it has five members.
const avgRp = c => (c.members < 5 ? null : Math.round(c.rp / c.members));
const myClanId = me => Number(me?.clans?.id ?? me?.clan?.id ?? me?.clan) || null;
const clanChip = (url, cls = 'v-clav') => `<i class="${cls}" style="background-image:${cssUrl(url || '')}"></i>`;
function modePills(mode) {
  return `<div class="pills v-modes" aria-label="Clan gamemode">${Object.entries(MODES).map(([k, [l, img]]) => `<button type="button" aria-pressed="${mode === k}" data-mode="${k}"><img src="${SITE}/${img}" alt="">${l}</button>`).join('')}</div>`;
}
// Clan descriptions are written in Markdown and go through the shared reader (core/markdown.js), without pictures.
const richText = t => RhythiaX.ExodusMarkdown.md(String(t || '').trim(), {images: false});

function clans(host, ctx) {
  const R = host.shadowRoot, ac = new AbortController(), sig = {signal: ac.signal}, $ = s => R.querySelector(s);
  const ui = shell(R, sig);
  const S = {q: parse(), data: null, loading: false, seq: 0, enter: true, me: undefined};

  function parse() {
    const p = new URLSearchParams(location.search), sort = p.get('sort');
    return {
      mode: parseMode(p.get('mode')), q: (p.get('q') || '').slice(0, 100),
      sort: CLAN_SORTS.some(([k]) => k === sort) ? sort : 'trophies', page: Math.max(1, parseInt(p.get('page'), 10) || 1),
    };
  }
  function urlOf(q) {
    const p = new URLSearchParams();
    if (q.mode !== 'normal') p.set('mode', q.mode);
    if (q.q) p.set('q', q.q);
    if (q.sort !== 'trophies') p.set('sort', q.sort);
    if (q.page > 1) p.set('page', String(q.page));
    const s = p.toString();
    return `/clans${s ? '?' + s : ''}`;
  }
  const go = patch => ctx.go(urlOf({...S.q, ...patch}));

  function action() {
    if (S.me === undefined) return '';
    const mine = myClanId(S.me);
    if (mine) return `<a class="btn" href="/clans/${mine}">Open my clan</a>`;
    if (S.me) return '<button class="btn primary" type="button" data-native-click="Create clan">Create clan</button>';
    return '<span class="cap v-clin">Please log in to create or manage a clan.</span><button class="btn" type="button" data-native-click="Sign in">Sign in</button>';
  }
  function head() {
    return `<section class="container b-head"><div class="b-title"><img src="${SITE}/winner.png" alt="" class="b-mascot"><div><span class="cap">Clans</span><h1>Clan leaderboards</h1><p>Browse clans, compare trophies, and explore their top players.</p></div></div>
      <aside class="v-maps-links" id="v-clact">${action()}</aside></section>`;
  }
  function bar() {
    const q = S.q;
    return `<div class="container v-mbar"><div class="v-mrow v-mpills">
      ${modePills(q.mode)}
      <form class="field v-mq" id="v-clfind"><svg class="ico" aria-hidden="true"><use href="#i-search"/></svg><span class="sr">Search clans by name or tag</span><input id="v-clq" type="search" maxlength="100" placeholder="Search clans by name or tag..." value="${esc(q.q)}" autocomplete="off"></form>
      <div class="pills" aria-label="Sort clans">${CLAN_SORTS.map(([k, l]) => `<button type="button" aria-pressed="${q.sort === k}" data-sort="${k}">${l}</button>`).join('')}</div>
    </div></div>`;
  }
  function table() {
    const d = S.data, mine = myClanId(S.me);
    const cols = `<div class="v-clcols" aria-hidden="true"><span>#</span><span>Clan</span><span data-tip="${TROPHY_TIP}">Trophies</span><span>Members</span><span>Avg RP</span><span>Total RP</span></div>`;
    if (!d) return `<div class="v-table">${cols}${Array.from({length: 12}, () => '<div class="skeleton" style="height:36px;margin:8px 12px;border-radius:3px"></div>').join('')}</div>`;
    if (!d.clans.length) return '<div class="empty" style="padding:72px 0"><b>No clans found.</b></div>';
    return `<div class="v-table ${S.loading ? 'busy' : ''}">${cols}${d.clans.map(c => { const a = avgRp(c); return `<a class="v-clrow ${c.id === mine ? 'me' : ''}" href="/clans/${esc(c.id)}${S.q.mode !== 'normal' ? `?mode=${S.q.mode}` : ''}">
      <span class="pos num ${c.rank <= 3 ? 'p' + c.rank : ''}">${fmt(c.rank)}</span>
      <span class="who">${clanChip(c.avatar)}<b>${esc(c.name)}</b>${c.acronym ? `<span class="tag">${esc(c.acronym)}</span>` : ''}${c.id === mine ? '<span class="tag you">Your clan</span>' : ''}</span>
      <span class="tr num">${TROPHY}${fmt(c.trophies)}</span><span class="num">${fmt(c.members)}</span>
      <span class="num ${a == null ? 'cap' : ''}" ${a == null ? 'data-tip="<b>Not shown</b><small>Shown from five members</small>"' : ''}>${a == null ? '—' : fmt(a)}</span>
      <span class="num rp">${fmt(Math.round(c.rp))}</span></a>`; }).join('')}</div>`;
  }
  function pager() {
    const d = S.data; if (!d || d.total <= d.perPage) return '';
    return pageNumbers(S.q.page, Math.ceil(d.total / d.perPage), {perPage: d.perPage, total: d.total, noun: 'clans'});
  }
  function render() {
    if (ac.signal.aborted) return;
    $('#hero').innerHTML = '';
    $('#body').innerHTML = `<div class="b-page v-mpage v-clpage ${S.enter ? 'enter' : ''}">${head()}<div id="v-mbar">${bar()}</div><section class="container v-sec v-mlist"><div id="v-cltab">${table()}</div><div id="v-mpager">${pager()}</div></section><div style="height:96px"></div></div>`;
  }
  function refresh() {
    if (ac.signal.aborted) return;
    if (!$('.v-clpage')) return render();
    const f = R.activeElement?.id;
    morph($('#v-mbar'), bar()); morph($('#v-cltab'), table()); morph($('#v-mpager'), pager()); morph($('#v-clact'), action());
    if (f === 'v-clq') { const i = $('#v-clq'); i?.focus(); i?.setSelectionRange(i.value.length, i.value.length); }
  }
  async function load() {
    const seq = ++S.seq, q = {...S.q};
    S.loading = true;
    const snap = await Data().clansSnapshot(q).catch(() => null);
    if (seq !== S.seq) return;
    if (snap) S.data = snap;
    refresh();
    try {
      const d = await Data().clans(q, ac.signal);
      if (seq !== S.seq) return;
      S.data = d;
    } catch (err) {
      if (seq !== S.seq || ac.signal.aborted) return;
      S.loading = false;
      // A list saved for another search or page is not shown under this one.
      if (!snap) { S.data = null; refresh(); $('#v-cltab').innerHTML = `<div class="empty" style="padding:72px 0"><b>Could not load clans.</b>${esc(err.message)}</div>`; return; }
      ui.toast('Showing the saved list; Rhythia did not answer.');
    }
    S.loading = false;
    refresh();
    S.enter = false;
  }

  R.addEventListener('click', e => {
    const t = e.target.closest('[data-mode],[data-sort],[data-page]');
    if (!t || t.disabled) return;
    const d = t.dataset;
    if (d.mode) { if (d.mode !== S.q.mode) go({mode: d.mode, page: 1}); return; }
    if (d.sort) { if (d.sort !== S.q.sort) go({sort: d.sort, page: 1}); return; }
    if (d.page) { go({page: Number(d.page)}); const el = $('.v-mlist'); if (el && el.getBoundingClientRect().top < 0) scrollTo({top: el.getBoundingClientRect().top + scrollY - 120, behavior: REDUCED ? 'auto' : 'smooth'}); }
  }, sig);
  let typing = 0;
  R.addEventListener('input', e => {
    if (e.target.id !== 'v-clq') return;
    clearTimeout(typing);
    const v = e.target.value.trim();
    typing = setTimeout(() => { if (v !== S.q.q) go({q: v, page: 1}); }, 300);
  }, sig);
  R.addEventListener('submit', e => {
    if (e.target.id !== 'v-clfind') return;
    e.preventDefault(); clearTimeout(typing);
    const v = $('#v-clq').value.trim(); if (v !== S.q.q) go({q: v, page: 1});
  }, sig);

  render();
  load();
  Data().signedIn().then(me => { if (ac.signal.aborted) return; S.me = me; refresh(); }).catch(() => {});

  return {
    state: () => ({}), idle: () => true, relayout() {},
    page() { const q = parse(); if (urlOf(q) === urlOf(S.q)) return; S.q = q; load(); },
    destroy() { ac.abort(); ui.hide(); clearTimeout(typing); },
  };
}

/* ════════════════════ Clan ════════════════════ */
function clan(host, ctx) {
  const R = host.shadowRoot, ac = new AbortController(), sig = {signal: ac.signal}, $ = s => R.querySelector(s);
  const ui = shell(R, sig);
  const id = Number(ctx.id);
  const S = {mode: parseMode(new URLSearchParams(location.search).get('mode')), d: null, ranks: null, me: undefined, scores: [], scorePage: 1, more: false, enter: true, seq: 0};

  const isOwner = () => Boolean(S.me && S.d && S.me.id === S.d.owner);
  const canInvite = () => Boolean(S.d && (S.d.canInvite || isOwner()));
  const isMember = () => Boolean(S.me && S.d && myClanId(S.me) === S.d.id);

  function actions() {
    const d = S.d; if (!d || !S.me) return '';
    const full = d.stats.totalMembers >= d.stats.memberLimit, out = [];
    // Invite, Leave and Manage are Exodus' own dialogs; Edit (with its picture upload) and Delete open Rhythia's.
    if (canInvite()) out.push(full ? '<button class="btn" type="button" disabled data-tip="<b>Clan is full</b>">Clan full</button>' : '<button class="btn primary" type="button" data-cl-invite>Invite</button>');
    if (isOwner()) out.push('<button class="btn" type="button" data-native-click="Edit clan">Edit clan</button>', '<button class="btn danger" type="button" data-native-click="Delete clan">Delete clan</button>');
    else if (isMember()) out.push('<button class="btn danger" type="button" data-cl-leave>Leave clan</button>');
    if (canInvite()) out.push('<button class="btn" type="button" data-cl-manage data-tip="<b>Manage the clan</b><small>Remove members, set friend and rival clans</small>">Manage</button>');
    return out.join('');
  }
  function hero() {
    const d = S.d, leader = d.members.find(m => m.id === d.owner), rk = S.ranks;
    const ranks = rk ? [['trophies', 'by trophies'], ['total-rp', 'by total RP'], ['avg-rp', 'by average RP']].filter(([k]) => rk[k]).map(([k, l]) => `<span class="v-chip plain num">#${fmt(rk[k])} ${l}</span>`).join('') : '';
    return `<div class="v-banner" style="background-image:${cssUrl(d.avatar || '')}"></div>
      <div class="container v-hero-in">
        <div class="v-cover" style="background-image:${cssUrl(d.avatar || '')}"></div>
        <div class="v-who"><span class="cap">Clan</span><h1>${esc(d.name)} ${d.acronym ? `<span class="v-acr">[${esc(d.acronym)}]</span>` : ''}</h1>
          <p class="v-by">${leader ? `<span>Clan leader <a href="/player/${esc(leader.id)}">${esc(leader.username)}</a></span>` : ''}<span data-tip="<b>${esc(fullDate(d.created))}</b>">Founded ${esc(ago(d.created))}</span></p>
          <div class="v-chips">${ranks}</div>
          <div class="v-act">${modePills(S.mode)}<span id="v-clacts" class="v-clacts">${actions()}</span></div>
        </div></div>
      <div class="container"><div class="v-kpis">
        <div data-tip="${TROPHY_TIP}"><small>Trophies</small><b class="num v-trk">${TROPHY}${fmt(d.stats.trophyCount)}</b></div>
        <div><small>Total RP</small><b class="num">${fmt(Math.round(d.stats.totalRp || 0))}</b></div>
        <div><small>Average RP</small><b class="num">${fmt(Math.round(d.stats.averageRpPerMember || 0))}</b></div>
        <div><small>Total members</small><b class="num">${fmt(d.stats.totalMembers)}<span> /${fmt(d.stats.memberLimit)}</span></b></div>
        <div ${d.stats.lastActivity ? `data-tip="<b>${esc(fullDate(d.stats.lastActivity))}</b>"` : ''}><small>Last score</small><b>${d.stats.lastActivity ? esc(ago(d.stats.lastActivity)) : '—'}</b></div>
      </div></div>`;
  }
  // Friends and rivals as plain links in one ruled row with the description.
  function relList(list) {
    return list.length ? list.map(c => `<a href="/clans/${esc(c.id)}">${clanChip(c.avatar_url)}${esc(c.name)}</a>`).join('') : '<span class="cap">None</span>';
  }
  function aboutSec() {
    const d = S.d, n = (k, one, many) => `${fmt(d.stats[k] || 0)} ${d.stats[k] === 1 ? one : many}`;
    return `<section class="container v-sec v-clabout">
      ${d.description.trim() ? `<div class="panel v-cldesc md">${richText(d.description)}</div>` : ''}
      <div class="panel v-clrel"><small>Friends</small><div>${relList(d.friends)}</div><span class="cap">Friended by ${n('friendedBy', 'clan', 'clans')}</span></div>
      <div class="panel v-clrel"><small>Rivals</small><div>${relList(d.rivals)}</div><span class="cap">Rivaled by ${n('rivaledBy', 'clan', 'clans')}</span></div>
    </section>`;
  }
  // Members in three columns, read down each one: place, the player, RP and their share of the clan's RP, with a
  // line under each as long as their RP against the clan's best.
  const cols = (n, k) => `grid-template-rows:repeat(${Math.max(1, Math.ceil(n / k))},auto)`;
  function membersSec() {
    const d = S.d, total = d.members.reduce((s, m) => s + m.rp, 0) || 1, top = Math.max(...d.members.map(m => m.rp), 1);
    const list = [...d.members].sort((a, b) => b.rp - a.rp);
    const countries = Object.entries(list.reduce((o, m) => { if (m.flag) o[m.flag] = (o[m.flag] || 0) + 1; return o; }, {})).sort((a, b) => b[1] - a[1]);
    const rows = list.map((m, i) => `<a class="v-cm ${S.me && m.id === S.me.id ? 'me' : ''}" href="/player/${esc(m.id)}${S.mode !== 'normal' ? `?mode=${S.mode}` : ''}">
      <span class="pos num ${i < 3 ? 'p' + (i + 1) : ''}">${fmt(i + 1)}</span>${av(m.avatar)}
      <span class="v-nm"><b>${esc(m.username)}${m.id === d.owner ? '<em class="lead">Leader</em>' : ''}${S.me && m.id === S.me.id ? '<em class="you">You</em>' : ''}</b><small>${flag(m.flag)}${fmt(m.plays)} plays</small></span>
      <span class="rp num" data-tip="<b>${pct(m.rp / total, 1)} of the clan’s RP</b><small>Out of ${fmt(Math.round(total))} RP</small>">${fmt(m.rp, 2)}<small>${pct(m.rp / total, 1)}</small></span>
      <i class="bar" style="width:${(m.rp / top) * 100}%"></i></a>`).join('');
    return `<section class="container v-sec" id="v-clmem"><div class="sec-head"><div><h2>Active members</h2><p class="lede">RP and each member’s share of the clan’s total.</p></div>
        ${countries.length ? `<div class="v-clcty" aria-label="Countries">${countries.map(([c, n]) => `<span data-tip="<b>${esc(c)}</b><small>${n} ${n === 1 ? 'member' : 'members'}</small>">${flag(c)}<b class="num">${n}</b></span>`).join('')}</div>` : ''}</div>
      ${list.length ? `<div class="panel v-cmcols" style="${cols(list.length, 3)}">${rows}</div>` : '<div class="empty"><b>No active members found.</b></div>'}</section>`;
  }
  // Top scores in two columns, read down each one.
  function scoreRow(s, i) {
    const [dl, dc] = diff(s.difficulty);
    return `<a class="v-cs" href="/score/${esc(s.id)}">
      <span class="pos num ${i < 3 ? 'p' + (i + 1) : ''}">${fmt(i + 1)}</span>${av(s.avatar)}
      <span class="v-nm"><b><i class="dot" style="--c:${dc}" data-tip="<b>${dl}</b>"></i><span data-link="/maps/${esc(s.mapId)}">${esc(s.title)}</span></b><small><span class="who" data-link="/player/${esc(s.userId)}">${esc(s.username)}</span><span data-tip="<b>${esc(fullDate(s.at))}</b>">${esc(ago(s.at))}</span></small></span>
      <span class="rp num">${fmt(s.rp)}<small> RP</small><span class="acc">${accTxt(s.acc)}${mods(s)}</span></span></a>`;
  }
  function scoresSec() {
    const d = S.d, left = d.scoreTotal - S.scores.length;
    return `<section class="container v-sec" id="v-clsc"><div class="sec-head"><div><h2>Top scores</h2><p class="lede">${fmt(d.scoreTotal)} ${d.scoreTotal === 1 ? 'score' : 'scores'} in ${esc(MODES[S.mode][0])}.</p></div></div>
      ${S.scores.length ? `<div class="panel v-cscols" style="${cols(S.scores.length, 2)}">${S.scores.map(scoreRow).join('')}</div>` : '<div class="empty"><b>This clan has no recorded top scores.</b></div>'}
      ${left > 0 ? `<div class="v-moreb"><button class="btn" type="button" data-more-scores ${S.more ? 'disabled' : ''}>${S.more ? 'Loading scores…' : `Show ${fmt(Math.min(left, 10))} more`}</button></div>` : ''}</section>`;
  }
  function render() {
    if (ac.signal.aborted) return;
    const d = S.d;
    morph($('#hero'), `<section class="v-hero map ${S.enter ? 'enter' : ''}">${hero()}</section>`);
    morph($('#body'), `<div class="v-page ${S.enter ? 'enter' : ''}">${aboutSec()}${membersSec()}${scoresSec()}<div style="height:96px"></div></div>`);
    document.title = `${d.name} | Rhythia`;
  }
  function skeleton() {
    $('#hero').innerHTML = '<section class="v-hero"><div class="container v-hero-in"><div class="v-cover skeleton"></div><div class="v-who"><div class="skeleton" style="width:40%;height:34px"></div><div class="skeleton" style="width:25%;margin-top:14px"></div></div></div></section>';
    $('#body').innerHTML = '';
  }
  async function load(fresh = false) {
    const seq = ++S.seq, mode = S.mode;
    // A Show more still being read belongs to the clan as it was.
    S.more = false;
    if (!fresh) {
      const snap = await Data().clanSnapshot(id, mode).catch(() => null);
      if (seq !== S.seq) return;
      if (snap) { S.d = snap; S.scores = snap.scores; S.scorePage = 1; render(); } else if (!S.d) skeleton();
    }
    try {
      const d = await Data().clanPage(id, mode, ac.signal);
      if (seq !== S.seq) return;
      S.d = d; S.scores = d.scores; S.scorePage = 1;
    } catch (err) {
      if (seq !== S.seq || ac.signal.aborted) return;
      if (!S.d) { $('#hero').innerHTML = ''; $('#body').innerHTML = `<div class="container"><div class="empty" style="padding:120px 0"><b>Could not load this clan</b>${esc(err.message)}<div style="margin-top:16px"><button class="btn" type="button" data-native-x>Show Rhythia's page</button></div></div></div>`; return; }
      ui.toast('Showing the saved clan; Rhythia did not answer.');
    }
    render();
    S.enter = false;
    Data().clanRanks(S.d, mode, ac.signal).then(r => { if (seq !== S.seq) return; S.ranks = r; morph($('.v-hero'), hero()); }).catch(() => {});
  }
  async function moreScores() {
    if (S.more || !S.d) return;
    S.more = true; morph.outer($('#v-clsc'), scoresSec());
    const seq = S.seq;
    try {
      const list = await Data().clanScores(id, S.mode, S.scorePage + 1, ac.signal);
      if (seq !== S.seq) return;
      S.scorePage++; S.scores = [...S.scores, ...list.filter(s => !S.scores.some(x => x.id === s.id))];
    } catch (err) {
      if (seq !== S.seq || ac.signal.aborted) return;
      ui.toast(`Could not load more scores: ${err.message}`);
    }
    S.more = false;
    morph.outer($('#v-clsc'), scoresSec());
  }

  // Invite by name, Leave and Manage, in the shell's dialog. Manage: sure is the member a first Remove asked about,
  // busy what is being sent, add the kind of clan being added ('friend' or 'rival'), res the clans found for it.
  const dlg = R.getElementById('cmp'), F = {kind: '', name: '', busy: false, sure: 0, add: '', q: '', res: null};
  // Rhythia allows four friend clans and four rivals.
  const REL_MAX = 4;
  let findTimer = 0, findAc = null;
  function manageHtml() {
    const d = S.d, off = F.busy ? 'disabled' : '';
    // As on Rhythia, the leader and the player managing stay.
    const people = d.members.filter(m => m.id !== d.owner && m.id !== S.me?.id);
    const kick = m => `<button class="btn mini ${F.sure === m.id ? 'danger' : ''}" type="button" data-cl-kick="${esc(m.id)}" ${off}>${F.busy === `kick:${m.id}` ? 'Removing…' : F.sure === m.id ? 'Remove for good' : 'Remove'}</button>`;
    const rel = (type, list) => `<div class="cl-rel"><div class="cl-relh"><b>${type === 'friend' ? 'Friend clans' : 'Rival clans'}</b><span class="cap num">${list.length} / ${REL_MAX}</span></div>
      ${list.map(c => `<div class="cl-mrow">${clanChip(c.avatar_url)}<b>${esc(c.name)}</b>${c.acronym ? `<span class="tag">${esc(c.acronym)}</span>` : ''}<button class="btn mini" type="button" data-cl-unrel="${esc(c.id)}" ${off}>${F.busy === `unrel:${c.id}` ? 'Removing…' : 'Remove'}</button></div>`).join('') || '<p class="cap">None yet.</p>'}
      ${F.add === type ? findHtml(type) : list.length < REL_MAX ? `<button class="btn mini cl-addb" type="button" data-cl-add="${type}" ${off}>Add a ${type} clan</button>` : ''}</div>`;
    return `<div class="cmp-head"><h2 id="cmp-title">Manage ${esc(d.name)}</h2>${closeX}</div><div class="cmp-body cd-body cl-manage">
      <h3 class="cl-h">Members<span class="cap num">${fmt(people.length)}</span></h3>
      ${people.length ? people.map(m => `<div class="cl-mrow">${flag(m.flag)}${av(m.avatar)}<b>${esc(m.username)}</b>${kick(m)}</div>`).join('') : '<p class="cap">No other members to manage.</p>'}
      ${F.sure ? '<p class="cap">They leave the clan and lose any admin rights in it.</p>' : ''}
      <h3 class="cl-h">Friends and rivals</h3>${rel('friend', d.friends)}${rel('rival', d.rivals)}</div>`;
  }
  function findHtml(type) {
    return `<div class="cl-find"><label class="field"><svg class="ico" aria-hidden="true"><use href="#i-search"/></svg><span class="sr">Find a ${type} clan</span><input id="cl-q" placeholder="Find a ${type} clan by name" value="${esc(F.q)}" autocomplete="off"></label>
      <div id="cl-res" class="cl-res">${resHtml()}</div><button class="btn mini" type="button" data-cl-addcancel>Cancel</button></div>`;
  }
  // The clans found, leaving out ones that are already a friend or a rival.
  function resHtml() {
    if (F.res === null) return F.q.trim() ? '<p class="cap">Looking…</p>' : '';
    const have = new Set([...S.d.friends, ...S.d.rivals].map(c => c.id)), list = F.res.filter(c => !have.has(c.id));
    return list.length ? list.map(c => `<button type="button" class="cl-mrow cl-pick" data-cl-pick="${esc(c.id)}" ${F.busy ? 'disabled' : ''}>${clanChip(c.avatar_url)}<b>${esc(c.name)}</b>${c.acronym ? `<span class="tag">${esc(c.acronym)}</span>` : ''}<span class="cap">${F.busy === `pick:${c.id}` ? 'Adding…' : 'Add'}</span></button>`).join('') : '<p class="cap">No clans found.</p>';
  }
  // The clan read again behind the dialog, which then shows what changed.
  async function managed(text) {
    ui.toast(text);
    await load(true);
    if (F.kind === 'manage' && dlg.open) morph(dlg, clHtml());
  }
  async function manageAct(kind, targetId) {
    if (F.busy) return;
    const d = S.d, n = Number(targetId);
    if (kind === 'kick' && F.sure !== n) { F.sure = n; morph(dlg, clHtml()); return; }
    F.busy = `${kind}:${n}`; F.sure = 0; morph(dlg, clHtml());
    try {
      if (kind === 'kick') { const m = d.members.find(x => x.id === n); await Data().removeClanMember(d.id, n); F.busy = false; await managed(`${m?.username || 'The player'} was removed from the clan.`); }
      else if (kind === 'unrel') { await Data().deleteClanRelationship(d.id, n); F.busy = false; await managed('Removed from the list.'); }
      else { const c = (F.res || []).find(x => x.id === n), type = F.add; await Data().setClanRelationship(d.id, n, type); F.busy = false; F.add = ''; F.q = ''; F.res = null; await managed(`${c?.name || 'The clan'} was added as a ${type} clan.`); }
    } catch (err) {
      F.busy = false; if (dlg.open) morph(dlg, clHtml());
      ui.toast(`Could not change the clan: ${failure(err)}`);
    }
  }
  function findClans(q) {
    clearTimeout(findTimer); findAc?.abort();
    F.q = q; F.res = null;
    const box = dlg.querySelector('#cl-res');
    if (box) box.innerHTML = resHtml();
    if (!q.trim()) return;
    findTimer = setTimeout(async () => {
      const mine = findAc = new AbortController();
      try { F.res = await Data().searchClans(q, S.d.id, mine.signal); } catch (err) { if (mine.signal.aborted) return; F.res = []; ui.toast(`Could not search clans: ${failure(err)}`); }
      if (mine.signal.aborted || F.q !== q || !dlg.open) return;
      const res = dlg.querySelector('#cl-res'); if (res) res.innerHTML = resHtml();
    }, 250);
  }
  const closeX = '<button class="iconbtn" type="button" data-cl-close aria-label="Close"><svg class="ico" aria-hidden="true"><use href="#i-x"/></svg></button>';
  function clHtml() {
    const d = S.d;
    if (F.kind === 'manage') return manageHtml();
    if (F.kind === 'leave') return `<div class="cmp-head"><h2 id="cmp-title">Leave ${esc(d.name)}?</h2>${closeX}</div><div class="cmp-body cd-body"><p>You will no longer be a member. To come back, a member who can invite has to invite you again.</p>
      <div class="cd-acts"><button class="btn" type="button" data-cl-close>Cancel</button><button class="btn danger" type="button" data-cl-ok ${F.busy ? 'disabled' : ''}>${F.busy ? 'Leaving…' : 'Leave clan'}</button></div></div>`;
    return `<div class="cmp-head"><h2 id="cmp-title">Invite to ${esc(d.name)}</h2>${closeX}</div><form class="cmp-body cd-body" id="cl-form">
      <label class="cd-field"><span>Player name</span><input id="cl-name" maxlength="40" required autocomplete="off" value="${esc(F.name)}" placeholder="Their Rhythia name"></label>
      <p class="cap">${fmt(d.stats.totalMembers)} of ${fmt(d.stats.memberLimit)} members. The invite shows in their notifications.</p>
      <div class="cd-acts"><button class="btn" type="button" data-cl-close>Cancel</button><button class="btn primary" type="submit" ${F.busy ? 'disabled' : ''}>${F.busy ? 'Sending…' : 'Send invite'}</button></div></form>`;
  }
  function openCl(kind) {
    Object.assign(F, {kind, name: '', busy: false, sure: 0, add: '', q: '', res: null});
    dlg.setAttribute('aria-labelledby', 'cmp-title'); dlg.classList.add('cd-dlg');
    dlg.innerHTML = clHtml(); dlg.showModal(); dlg.querySelector('#cl-name')?.focus();
  }
  async function clSave() {
    if (F.busy) return;
    if (F.kind === 'invite' && !F.name.trim()) { ui.toast('Type the player’s name.'); return; }
    F.busy = true; morph(dlg, clHtml());
    try {
      if (F.kind === 'invite') { await Data().inviteToClan(S.d.id, F.name); dlg.close(); ui.toast(`Invite sent to ${F.name.trim()}.`); }
      else {
        await Data().leaveClan(S.d.id); dlg.close(); ui.toast(`You left ${S.d.name}.`);
        // The player read on opening still has the clan: read them again (leaveClan dropped the saved one), or, when
        // that fails, drop the clan from the copy, so Leave and "You" go away.
        const me = await Data().signedIn();
        S.me = me === undefined ? {...S.me, clans: null, clan: null} : me;
        load(true);
      }
    } catch (err) {
      F.busy = false; if (dlg.open) morph(dlg, clHtml());
      ui.toast(`Could not ${F.kind === 'invite' ? 'invite' : 'leave'}: ${failure(err)}`);
    }
  }
  dlg.addEventListener('close', () => { clearTimeout(findTimer); findAc?.abort(); if (F.kind) { F.kind = ''; dlg.classList.remove('cd-dlg'); } }, sig);
  dlg.addEventListener('submit', e => { if (e.target.id === 'cl-form') { e.preventDefault(); clSave(); } }, sig);
  dlg.addEventListener('input', e => { if (e.target.id === 'cl-name') F.name = e.target.value; if (e.target.id === 'cl-q') findClans(e.target.value); }, sig);

  R.addEventListener('click', e => {
    if (e.target.closest('[data-native-x]')) { ctx.showNative(); return; }
    // After Rhythia's own dialog (invite, edit, leave) closes, read the clan again.
    if (e.target.closest('[data-native-click]')) { ctx.afterNativeDialog(() => { if (!ac.signal.aborted && location.pathname === `/clans/${id}`) load(true); }); return; }
    if (e.target.closest('[data-cl-invite]')) { openCl('invite'); return; }
    if (e.target.closest('[data-cl-leave]')) { openCl('leave'); return; }
    if (e.target.closest('[data-cl-manage]')) { openCl('manage'); return; }
    const m = e.target.closest('[data-cl-kick],[data-cl-unrel],[data-cl-pick],[data-cl-add],[data-cl-addcancel]');
    if (m && !m.disabled && F.kind === 'manage') {
      const md = m.dataset;
      if (md.clKick) return manageAct('kick', md.clKick);
      if (md.clUnrel) return manageAct('unrel', md.clUnrel);
      if (md.clPick) return manageAct('pick', md.clPick);
      clearTimeout(findTimer); findAc?.abort();
      Object.assign(F, {add: md.clAdd || '', q: '', res: null, sure: 0});
      morph(dlg, clHtml()); dlg.querySelector('#cl-q')?.focus();
      return;
    }
    if (e.target.closest('[data-cl-close]')) { dlg.close(); return; }
    if (e.target.closest('[data-cl-ok]')) { clSave(); return; }
    const t = e.target.closest('[data-mode],[data-more-scores]');
    if (!t || t.disabled) return;
    if (t.dataset.mode) {
      if (t.dataset.mode === S.mode) return;
      ctx.go(`/clans/${id}${t.dataset.mode !== 'normal' ? `?mode=${t.dataset.mode}` : ''}`);
      return;
    }
    if ('moreScores' in t.dataset) moreScores();
  }, sig);

  load();
  Data().signedIn().then(me => { if (ac.signal.aborted) return; S.me = me; if (S.d) render(); }).catch(() => {});

  return {
    state: () => ({}), idle: () => !S.more, relayout() {},
    page() { const m = parseMode(new URLSearchParams(location.search).get('mode')); if (m === S.mode) return; S.mode = m; S.ranks = null; load(); },
    destroy() { clearTimeout(findTimer); findAc?.abort(); ac.abort(); ui.hide(); if (dlg.open) dlg.close(); },
  };
}

const css = `
.v-modes button img{height:15px}
[data-theme="white"] .v-modes img{filter:invert(1)}
.v-clin{max-width:200px}
.v-trico{width:15px;height:15px;flex:none;fill:#eab308}
.v-clcols,.v-clrow{display:grid;grid-template-columns:52px minmax(0,1fr) 100px 90px 100px 120px;align-items:center;gap:12px}
.v-clcols{padding:10px 12px;font-size:12px;font-weight:600;color:var(--muted);border-bottom:var(--rule-w) solid var(--line)}
.v-clcols span:nth-child(n+3),.v-clrow > span:nth-child(n+3){text-align:right;justify-content:flex-end}
.v-clrow{padding:13px 12px;border-radius:4px;transition:background-color .15s}
.v-clrow + .v-clrow{box-shadow:0 -1px 0 var(--line)}
.v-clrow:hover{background:rgba(var(--ink),.045)}
.v-clrow.me,.v-cm.me{background:var(--accent-soft)}
.v-clrow .pos,.v-cm .pos,.v-cs .pos{font-weight:750;color:var(--muted);text-align:center}
.v-clrow .pos.p1,.v-cm .pos.p1,.v-cs .pos.p1{color:#e2b43a}.v-clrow .pos.p2,.v-cm .pos.p2,.v-cs .pos.p2{color:#b6c0cd}.v-clrow .pos.p3,.v-cm .pos.p3,.v-cs .pos.p3{color:#d08a5c}
.v-clrow .who{display:flex;align-items:center;gap:10px;min-width:0}
.v-clrow .who b{font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.v-clrow .tag{flex:none;padding:1px 6px;border-radius:2px;font-size:11px;font-weight:700;color:var(--muted);box-shadow:inset 0 0 0 1px var(--line-2)}
.tag.you{color:var(--accent-2);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--accent) 45%,transparent)}
.v-clrow .tr{display:inline-flex;align-items:center;gap:6px;font-weight:700;color:#facc15}
[data-theme="white"] .v-clrow .tr{color:#a16207}
.v-clrow .rp{font-weight:750}
.v-clav{display:block;width:44px;height:22px;flex:none;border-radius:2px;background:var(--panel-3) center/cover}
.v-acr{font-size:.55em;font-weight:650;color:var(--muted);letter-spacing:0}
.v-act .v-modes{height:40px;align-items:stretch}
.v-act .v-modes button{height:auto}
.v-clacts{display:contents}
.v-trk{display:inline-flex!important;align-items:center;gap:8px;color:#facc15}
.v-trk .v-trico{width:20px;height:20px}
[data-theme="white"] .v-trk{color:#a16207}
/* Manage (a clan manager's dialog): members to remove, friend and rival clans. */
.cl-manage{gap:6px}
.cl-h{display:flex;align-items:baseline;gap:8px;margin:10px 0 2px;font-size:15px;font-weight:750}
.cl-h:first-child{margin-top:0}
.cl-mrow{display:flex;align-items:center;gap:10px;min-width:0;padding:6px 8px;border-radius:4px}
.cl-mrow > b{flex:1;min-width:0;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cl-mrow .tag{flex:none;padding:1px 6px;border-radius:2px;font-size:11px;font-weight:700;color:var(--muted);box-shadow:inset 0 0 0 1px var(--line-2)}
.cl-rel{display:flex;flex-direction:column;gap:2px;padding:10px 0;border-top:var(--rule-w) solid var(--line)}
.cl-relh{display:flex;align-items:baseline;gap:8px;padding:0 8px}
.cl-addb{align-self:flex-start;margin:4px 8px 0}
.cl-find{display:flex;flex-direction:column;gap:6px;margin:4px 8px 0}
.cl-find .field{height:38px}
.cl-find input{flex:1;min-width:0;border:0;background:none;color:var(--text);font:inherit;outline:none}
.cl-res{display:flex;flex-direction:column;max-height:240px;overflow:auto}
.cl-pick{width:100%;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
.cl-pick:hover,.cl-pick:focus-visible{background:var(--panel-2)}
.cl-find > .btn{align-self:flex-start}
@media (max-width:640px){.v-clcols,.v-clrow{grid-template-columns:32px minmax(0,1fr) 64px 80px;gap:8px}.v-clcols span:nth-child(4),.v-clcols span:nth-child(5),.v-clrow > span:nth-child(4),.v-clrow > span:nth-child(5),.v-clrow .tag{display:none}
  .v-mbar .v-modes{width:100%}.v-mbar .v-modes button{flex:1}}
/* The clan's description, friends and rivals: one ruled row (Lines), three panels (Floating). */
.v-clabout{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) minmax(0,1fr);gap:0 32px}
.v-clabout > .panel{padding:16px 0;border-top:var(--rule-w) solid var(--line);border-bottom:var(--rule-w) solid var(--line)}
[data-variant="float"] .v-clabout > .panel{padding:16px 20px;border:0}
.v-cldesc{line-height:1.55;color:var(--text-2);overflow-wrap:anywhere}
.v-cldesc a{color:var(--accent-2);font-weight:600}
.v-cldesc a:hover{text-decoration:underline;text-underline-offset:3px}
.v-cldesc > :first-child{margin-top:0}.v-cldesc > :last-child{margin-bottom:0}
.v-clrel > small{display:block;margin-bottom:6px;font-size:12.5px;font-weight:600;color:var(--muted)}
.v-clrel > div{display:flex;flex-wrap:wrap;gap:6px 16px}
.v-clrel a{display:inline-flex;align-items:center;gap:8px;min-width:0;font-weight:650}
.v-clrel a:hover{color:var(--accent-2)}
.v-clrel .v-clav{width:32px;height:16px}
.v-clrel > .cap{display:block;margin-top:6px;font-size:12.5px}
.v-clcty{display:flex;flex-wrap:wrap;gap:4px 14px}
.v-clcty span{display:inline-flex;align-items:center;gap:6px;font-size:13px;color:var(--text-2)}
/* Members (three columns) and top scores (two), each column read downwards. */
.v-cmcols,.v-cscols{display:grid;grid-auto-flow:column;column-gap:32px;border-top:var(--rule-w) solid var(--line)}
.v-cmcols{grid-template-columns:repeat(3,minmax(0,1fr))}
.v-cscols{grid-template-columns:repeat(2,minmax(0,1fr));column-gap:40px}
[data-variant="float"] :is(.v-cmcols,.v-cscols){padding:4px 20px;border-top:0}
.v-cm,.v-cs{position:relative;display:grid;grid-template-columns:24px 32px minmax(0,1fr) auto;align-items:center;gap:10px;min-width:0;padding:10px 0 12px;border-bottom:var(--rule-w) solid var(--line)}
.v-cs{padding:10px 0}
.v-cm .v-av,.v-cs .v-av{width:32px;height:32px}
.v-cm .pos,.v-cs .pos{font-size:12.5px;text-align:right}
.v-cm .v-nm,.v-cs .v-nm{display:flex;flex-direction:column;min-width:0;line-height:1.3}
.v-cm .v-nm b,.v-cs .v-nm b{display:flex;align-items:center;gap:6px;min-width:0;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.v-cs .v-nm b > span{overflow:hidden;text-overflow:ellipsis}
.v-cm .v-nm em{flex:none;font-style:normal;font-size:12px;font-weight:600}
.v-cm .v-nm em.lead{color:#d6a21e}.v-cm .v-nm em.you{color:var(--accent-2)}
[data-theme="white"] .v-cm .v-nm em.lead{color:#a16207}
.v-cm .v-nm small,.v-cs .v-nm small{display:flex;align-items:center;gap:6px;min-width:0;font-size:12px;color:var(--muted);white-space:nowrap}
.v-cs .v-nm small .who{font-weight:600;color:var(--text-2)}
.v-cm .v-flag{width:16px;height:11px;border-radius:1px}
.v-cm .rp,.v-cs .rp{display:flex;flex-direction:column;align-items:flex-end;font-weight:750;line-height:1.3;text-align:right}
.v-cm .rp small{font-size:12px;font-weight:600;color:var(--muted)}
.v-cs .rp{display:block}
.v-cs .rp > small{font-size:11px;font-weight:600;color:var(--muted)}
.v-cs .acc{display:flex;align-items:center;justify-content:flex-end;gap:6px;font-size:12.5px;font-weight:500;color:var(--text-2)}
.v-cs .acc .mods{transform:scale(.85);transform-origin:right center}
.v-cs .dot{width:4px;height:12px;flex:none;border-radius:1px;background:var(--c)}
.v-cm .bar{position:absolute;left:0;bottom:-1px;height:2px;background:var(--accent-fill,var(--accent));opacity:.85}
.v-cm:hover .v-nm b,.v-cs:hover .v-nm b{color:var(--accent-2)}
@media (max-width:1000px){.v-cmcols{grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-flow:row;grid-template-rows:none!important}.v-cscols{grid-template-columns:1fr;grid-auto-flow:row;grid-template-rows:none!important}.v-clabout{grid-template-columns:1fr}}
@media (max-width:640px){.v-cmcols{grid-template-columns:1fr}}
`;

K().page('clans', clans, css);
K().page('clan', clan);
})();
