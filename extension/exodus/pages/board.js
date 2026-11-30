// =============================================
// Reimagined for Rhythia — Exodus leaderboards
// =============================================
// Rhythia's leaderboard (country, mode, inactive players, pages; all in the URL,
// as on Rhythia) with movement over a day, 7 or 30 days. The day comes from
// Rhythia; 7 and 30 days come from the community history on the Reimagined VPS,
// under the same consent rule as the rest of the extension.

var RhythiaX = RhythiaX || {};

RhythiaX.ExodusBoard = function mountExodusBoard(host, ctx) {
'use strict';

const R = host.shadowRoot;
const ac = new AbortController(), sig = {signal: ac.signal};
const Data = RhythiaX.ExodusData;
const {SITE, esc, fmt} = RhythiaX.ExodusKit;
const $ = s => R.querySelector(s);
const cssUrl = RhythiaX.ExodusKit.cssUrl;
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MODES = {normal: ['Lock', 'lock.png', 'rp', 'position', 'change'], spin: ['Spin', 'spincam.png', 'spinRp', 'spinPosition', 'spinChange'], vr: ['VR', 'vr.png', 'vrRp', 'vrPosition', 'vrChange']};
const PERIODS = [['today', 'Today'], ['7d', '7 days'], ['30d', '30 days']];
const {countryName: country, countryPicker} = RhythiaX.ExodusKit;
// A supporter's row is Rhythia's supporter card: its background art and the heart.
const SUP_BG = `<picture class="b-supbg" aria-hidden="true"><source media="(min-width: 1024px)" srcset="${SITE}/supporterbg.png"><img src="${SITE}/supporterbg-mobile.png" alt=""></picture>`;
const HEART = `<img class="b-heart" src="${SITE}/supporterheart.png" alt="Rhythia Supporter" data-tip="<b>Rhythia Supporter</b><small>Supports Rhythia’s development</small>">`;
// Rhythia's title, as its leaderboard shows it next to a name (core/kit.js titleOf; art in /titles/).
const titleImg = (rp, pos) => { const {id: k, name: l} = RhythiaX.ExodusKit.titleOf(rp || 0, pos); return `<img class="b-tt" src="${SITE}/titles/${k}.png" alt="${l}" data-tip="<b>${l}</b><small>Rhythia title</small>">`; };
const morph = (el, html) => RhythiaX.ExodusKit.morph(el, html);
// dq is the query the shown data belongs to; while another one loads, the rows keep their own mode.
const S = {q: parse(), dq: null, period: '', data: null, hist: null, histBusy: false, allowed: false, me: null, loading: false, seq: 0, enter: !ctx.quiet};
const cp = countryPicker(R, {current: () => S.q.flag, mine: () => S.me?.flag || '', pick: flag => go({flag, page: 1}), redraw: () => morph($('#b-bar'), bar()), signal: ac.signal});
const mode = () => (S.dq || S.q).mode;
const wantsHist = q => S.allowed && q.mode === 'normal';

function parse() {
  const m = location.pathname.match(/^\/leaderboards(?:\/([A-Za-z]{2}))?\/?$/), sp = new URLSearchParams(location.search), mode = sp.get('mode');
  return {flag: (m?.[1] || '').toUpperCase(), mode: mode === 'spin' || mode === 'vr' ? mode : 'normal', inactive: sp.get('inactive') === 'true', page: Math.max(1, parseInt(sp.get('page'), 10) || 1)};
}
function urlOf(q) {
  const p = new URLSearchParams();
  if (q.mode !== 'normal') p.set('mode', q.mode);
  if (q.inactive) p.set('inactive', 'true');
  if (q.page > 1) p.set('page', String(q.page));
  const s = p.toString();
  return `/leaderboards${q.flag ? '/' + q.flag : ''}${s ? '?' + s : ''}`;
}
const go = patch => ctx.go(urlOf({...S.q, ...patch}));
// Movement over 7 or 30 days needs the community history, which is Lock only.
const periodOk = p => p === 'today' || (S.allowed && S.q.mode === 'normal');
// Movement for a player whose history is still on its way.
const WAIT = 'wait';
const period = () => periodOk(S.period) ? S.period : 'today';

/* ── Tooltip and toast (core/kit.js, as on the other pages; Rhythia's own buttons are opened below) ── */
const {hide: hideTip} = RhythiaX.ExodusKit.tips(R, sig);
const toast = m => RhythiaX.ExodusKit.toast(R, m);

/* ── Movement ── */
const daysAgo = n => { const d = new Date(); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };
function move(u) {
  const [, , rpK, , chK] = MODES[mode()], pos = u.rank;
  if (period() === 'today') return {places: u[chK] || 0, rp: null};
  const h = S.hist?.[u.id];
  if (!h) return S.histBusy ? WAIT : null;
  if (!h.length) return null;
  const rankK = S.q.flag ? 'countryRank' : 'globalRank', from = daysAgo(period() === '7d' ? 7 : 30);
  const old = h.find(d => d.date >= from && d[rankK] > 0 && d.skillPoints > 0);
  if (!old || old.date >= daysAgo(0)) return null;
  return {places: pos ? old[rankK] - pos : 0, rp: u[rpK] - old.skillPoints, oldRank: old[rankK], since: old.date};
}
function spark(u) {
  if (!S.hist?.[u.id] && S.histBusy) return '<span class="b-spark wait skeleton" aria-hidden="true"></span>';
  const h = (S.hist?.[u.id] || []).filter(d => d.skillPoints > 0).slice(-31);
  if (h.length < 3) return '<span class="b-spark none" aria-hidden="true"></span>';
  const v = h.map(d => d.skillPoints), lo = Math.min(...v), hi = Math.max(...v), span = hi - lo || 1, W = 84, H = 24;
  const d = v.map((x, i) => `${i ? 'L' : 'M'}${(i * W / (v.length - 1)).toFixed(1)},${(H - 2 - (x - lo) / span * (H - 4)).toFixed(1)}`).join('');
  const gain = v.at(-1) - v[0];
  return `<svg class="b-spark ${gain > 0.5 ? 'up' : gain < -0.5 ? 'down' : ''}" viewBox="0 0 ${W} ${H}" data-tip="<b>${gain >= 0 ? '+' : '−'}${fmt(Math.abs(gain), 1)} RP</b><small>Rhythm points over ${h.length - 1} days</small>"><path d="${d}"/></svg>`;
}
const placesTxt = n => n > 0 ? `▲ ${fmt(n)}` : n < 0 ? `▼ ${fmt(-n)}` : '–';
const scope = () => period() === 'today' ? 'since yesterday' : `in ${period() === '7d' ? '7' : '30'} days`;

/* ── Header ── */
function head() {
  // A saved copy carries no userPosition (undefined): the position is unknown until the fresh page is in, so no
  // 'Not ranked' text is shown for it. Rhythia itself sends null or 0 for a player who is not on this board.
  const me = S.me, pos = S.data?.userPosition, m = MODES[S.q.mode];
  const card = me
    ? `<a class="b-me-av" href="/player/${esc(me.id)}" style="background-image:${cssUrl(me.avatar_url)}" aria-label="Your profile"></a>
       <div><small>Your position${S.q.flag ? ` in ${esc(country(S.q.flag))}` : ''} · ${m[0]}</small><strong class="num">${pos ? '#' + fmt(pos) : '—'}</strong>
       ${pos ? `<button class="b-link" type="button" data-mine>Show my page</button>` : pos === undefined ? '' : '<span class="cap">Not ranked here yet</span>'}</div>`
    : `<p>Please log in to see your position here!</p><button class="btn" type="button" data-native-click="Sign in">Sign in</button>`;
  return `<section class="container b-head">
    <div class="b-title"><img src="${SITE}/mascot.png" alt="" class="b-mascot"><div><span class="cap">Leaderboards</span><h1>Compete and track your performance</h1><p>Compare scores, track your progress, and see where you rank.</p></div></div>
    <aside class="b-me ${me ? '' : 'out'}">${card}</aside>
  </section>`;
}
function bar() {
  const q = S.q;
  return `<div class="container b-bar">
    ${cp.html()}
    <div class="pills" aria-label="Game mode">${Object.entries(MODES).map(([k, v]) => `<button type="button" aria-pressed="${q.mode === k}" data-mode="${k}"><img src="${SITE}/${v[1]}" alt="">${v[0]}</button>`).join('')}</div>
    <div class="pills" aria-label="Movement period">${PERIODS.map(([k, l]) => `<button type="button" aria-pressed="${period() === k}" data-period="${k}" ${periodOk(k) ? '' : `aria-disabled="true" data-tip="${!S.allowed ? '<b>Community history is off</b><small>Turn it on in the Reimagined popup.</small>' : '<b>Lock only</b><small>Movement over days is tracked for Lock only.</small>'}"`}>${l}</button>`).join('')}</div>
    <label class="b-switch"><input type="checkbox" id="b-inactive" ${q.inactive ? 'checked' : ''}><i aria-hidden="true"></i>Include inactive</label>
  </div>`;
}

/* ── Highlights: what moved on this page ── */
function highlights() {
  const rows = S.data?.rows || [];
  if (!rows.length) return '';
  const [, , rpK] = MODES[mode()], all = rows.map(u => ({u, m: move(u)})), moved = all.filter(x => x.m && x.m !== WAIT);
  const waiting = all.filter(x => x.m === WAIT).length;
  // Nothing known yet: placeholders of the same size, so nothing moves when the history comes.
  if (waiting && !moved.length) return `<section class="container b-hls" aria-label="Highlights" aria-busy="true">
    <div class="b-hls-head"><h2>On this page <span>· last ${period() === '7d' ? '7' : '30'} days</span></h2><span class="cap">Loading history…</span></div>
    <div class="b-hls-row">${['Biggest climb', 'Biggest drop', 'Most RP gained', 'Closest race'].map(l => `<div class="b-hl"><small>${l}</small><div class="skeleton" style="width:70%;height:26px"></div><div class="skeleton" style="width:55%;height:24px"></div><div class="skeleton" style="width:45%;height:14px"></div></div>`).join('')}</div></section>`;
  const best = moved.filter(x => x.m.places > 0).sort((a, b) => b.m.places - a.m.places)[0];
  const worst = moved.filter(x => x.m.places < 0).sort((a, b) => a.m.places - b.m.places)[0];
  const gain = period() !== 'today' ? moved.filter(x => x.m.rp > 0).sort((a, b) => b.m.rp - a.m.rp)[0] : null;
  let race = null;
  for (let i = 0; i + 1 < rows.length; i++) { const gap = rows[i][rpK] - rows[i + 1][rpK]; if (gap >= 0 && (!race || gap < race.gap)) race = {a: rows[i], b: rows[i + 1], gap}; }
  const who = u => `<a class="b-hl-who" href="/player/${esc(u.id)}"><i style="background-image:${cssUrl(u.avatar)}"></i><b>${esc(u.username)}</b></a>`;
  const card = (label, body, tone = '') => `<div class="b-hl ${tone}"><small>${label}</small>${body}</div>`;
  const none = t => `<p class="cap">${t}</p>`;
  return `<section class="container b-hls" aria-label="Highlights">
    <div class="b-hls-head"><h2>On this page <span>· ${period() === 'today' ? 'since yesterday' : `last ${period() === '7d' ? '7' : '30'} days`}</span></h2>${period() !== 'today' && waiting ? `<span class="cap">${fmt(waiting)} ${waiting === 1 ? 'player' : 'players'} still loading</span>` : ''}</div>
    <div class="b-hls-row">
      ${card('Biggest climb', best ? `${who(best.u)}<strong class="num up">▲ ${fmt(best.m.places)}</strong><span class="num">${best.m.oldRank ? `#${fmt(best.m.oldRank)} → #${fmt(best.u.rank)}` : `Now #${fmt(best.u.rank)}`}</span>` : none('Nobody here climbed.'), 'up')}
      ${card('Biggest drop', worst ? `${who(worst.u)}<strong class="num down">▼ ${fmt(-worst.m.places)}</strong><span class="num">${worst.m.oldRank ? `#${fmt(worst.m.oldRank)} → #${fmt(worst.u.rank)}` : `Now #${fmt(worst.u.rank)}`}</span>` : none('Nobody here dropped.'), 'down')}
      ${period() !== 'today' ? card('Most RP gained', gain ? `${who(gain.u)}<strong class="num">+${fmt(gain.m.rp, 1)}</strong><span class="num">${fmt(gain.u[rpK], 2)} RP now</span>` : none('No RP gained here.')) : ''}
      ${card('Closest race', race ? `<div class="b-race">${who(race.a)}<span>vs</span>${who(race.b)}</div><strong class="num">${fmt(race.gap, 2)} RP</strong><span class="num">between #${fmt(race.a.rank)} and #${fmt(race.b.rank)}</span>` : none('—'))}
    </div>
  </section>`;
}

/* ── Table ── */
function table() {
  const d = S.data, [, , rpK, posK] = MODES[mode()];
  if (!d) return `<div class="b-rows">${Array.from({length: 12}, () => '<div class="b-row sk"><div class="skeleton" style="height:22px;width:100%"></div></div>').join('')}</div>`;
  if (!d.rows.length) return '<div class="empty" style="padding:64px 0"><b>No players here</b>Try another country or include inactive players.</div>';
  // The 30-day column is there from the start when history can come, so the table does not shift.
  const showTrend = S.allowed && mode() === 'normal';
  return `<div class="b-cols ${showTrend ? 'trend' : ''}" aria-hidden="true"><span>#</span><span>${period() === 'today' ? 'Today' : period() === '7d' ? '7 days' : '30 days'}</span><span>Player</span>${showTrend ? '<span>30 days</span>' : ''}<span>Rhythm points</span><span>Play count</span></div>
    <div class="b-rows ${showTrend ? 'trend' : ''} ${S.enter ? 'anim' : ''}">${d.rows.map((u, i) => {
      const m = move(u), pos = u.rank, mine = S.me && String(S.me.id) === String(u.id);
      // With Include inactive, Rhythia sends no position for a player without a score in 30 days.
      const idle = S.dq?.inactive && u[posK] == null ? `<span class="b-idle" data-tip="<b>Inactive</b><small>No score in the last 30 days, so not on the usual leaderboard. The next score brings the rank back.</small>">Inactive</span>` : '';
      const mv = m === WAIT ? '<span class="b-mv"><i class="skeleton b-mvsk"></i></span>' : m ? `<span class="b-mv ${m.places > 0 ? 'up' : m.places < 0 ? 'down' : ''}" data-tip="${m.places ? `<b>${m.places > 0 ? 'Up' : 'Down'} ${fmt(Math.abs(m.places))} place${Math.abs(m.places) === 1 ? '' : 's'}</b><small>${scope()}${m.rp != null ? ` · ${m.rp >= 0 ? '+' : '−'}${fmt(Math.abs(m.rp), 1)} RP` : ''}</small>` : `<b>No change</b><small>${scope()}</small>`}">${placesTxt(m.places)}</span>`
        : `<span class="b-mv none" data-tip="<b>No history yet</b><small>Not tracked long enough</small>">·</span>`;
      return `<a class="b-row ${mine ? 'me' : ''} ${u.verified ? 'sup' : ''}" href="/player/${esc(u.id)}" style="--i:${Math.min(i, 30)}">${u.verified ? SUP_BG : ''}
        <span class="pos num ${pos <= 3 ? 'p' + pos : ''}">${fmt(pos)}</span>${mv}
        <span class="who">${u.flag ? `<img class="b-flag" src="${SITE}/flags/${esc(u.flag)}.svg" alt="${esc(u.flag)}" ${u.flag !== S.q.flag ? `data-link="${esc(urlOf({...S.q, flag: u.flag, page: 1}))}" data-tip="<b>${esc(country(u.flag))}</b><small>Open its leaderboard</small>"` : ''}>` : ''}<i class="av" style="background-image:${cssUrl(u.avatar)}"></i><b>${esc(u.username)}</b>${idle}${titleImg(u[rpK], u[posK])}${u.clan ? `<span class="tag" data-link="/clans/${esc(u.clan.id)}" data-tip="<b>Open the clan</b>">${esc(u.clan.acronym)}</span>` : ''}${u.verified ? HEART : ''}</span>
        ${showTrend ? spark(u) : ''}
        <span class="rp num">${fmt(u[rpK], 2)}</span><span class="pc num">${fmt(u.plays)}</span></a>`;
    }).join('')}</div>`;
}
function pager() {
  const d = S.data; if (!d || d.total <= d.perPage) return '';
  return RhythiaX.ExodusKit.pager(S.q.page, Math.ceil(d.total / d.perPage), '', {perPage: d.perPage, total: d.total});
}

/* ── Rendering ── */
// Once the page is left, late answers (history parts, a slow board) draw nothing: the next page may share b-page.
function render() {
  if (ac.signal.aborted) return;
  $('#hero').innerHTML = '';
  $('#body').innerHTML = `<div class="b-page ${S.enter ? 'enter' : ''}"><div id="b-headw">${head()}</div><div id="b-bar">${bar()}</div><div id="b-hls">${highlights()}</div>
    <section class="container b-table" aria-label="Leaderboard"><div class="panel b-panel ${S.loading ? 'busy' : ''}" id="b-table">${table()}</div><div id="b-pager">${pager()}</div></section><div style="height:96px"></div></div>`;
  // The entrance plays once. Without this, any part redrawn later (the bar when the country list opens) would fade in again.
  if (S.enter) setTimeout(() => $('.b-page')?.classList.remove('enter'), 900);
}
function refresh() {
  if (ac.signal.aborted) return;
  if (!$('#b-table')) return render();
  // Brought up to date in place: rows, pictures and running animations stay where they are.
  morph($('#b-headw'), head());
  if (!cp.isOpen) morph($('#b-bar'), bar());
  morph($('#b-hls'), highlights());
  const t = $('#b-table'); morph(t, table()); t.classList.toggle('busy', S.loading);
  morph($('#b-pager'), pager());
}

// A place is the order on the page, as on Rhythia: a country or the inactive view has its own ranks.
function ranked(data, q) {
  data.rows.forEach((u, i) => { u.rank = (q.page - 1) * (data.perPage || 50) + i + 1; });
  return data;
}

// Paint the saved copy at once, then the fresh page; the community history follows, from its
// cache at once where it has it.
async function load() {
  const seq = ++S.seq, q = {...S.q};
  S.loading = true;
  const snap = await Data.boardSnapshot(q).catch(() => null);
  if (seq !== S.seq) return;
  if (snap) {
    S.data = ranked(snap, q); S.dq = q;
    if (wantsHist(q)) { S.histBusy = true; S.hist = {...S.hist, ...(await Data.historiesCached(snap.rows.map(u => u.id)).catch(() => null))}; }
    if (seq !== S.seq) return;
  }
  refresh();
  let data;
  try {
    data = await Data.board(q, ac.signal);
  } catch (err) {
    if (seq !== S.seq || ac.signal.aborted) return;
    S.loading = false; S.histBusy = false;
    if (!S.data) { $('#b-table').innerHTML = `<div class="empty" style="padding:64px 0"><b>Could not load the leaderboard</b>${esc(err.message)}<div style="margin-top:14px"><button class="btn" type="button" data-retry>Try again</button></div></div>`; return; }
    refresh(); toast('Showing the saved leaderboard; Rhythia did not answer.');
    return;
  }
  if (seq !== S.seq) return;
  S.data = ranked(data, q); S.dq = q; S.loading = false; S.histBusy = wantsHist(q);
  refresh();
  S.enter = false;
  if (!S.histBusy) return;
  await Data.histories(data.rows.map(u => u.id), ac.signal, part => {
    if (seq !== S.seq) return;
    S.hist = {...S.hist, ...part};
    refresh();
  }).catch(() => null);
  if (seq !== S.seq) return;
  S.histBusy = false;
  refresh();
}

R.addEventListener('click', e => {
  const t = e.target.closest('[data-mode],[data-period],[data-page],[data-mine],[data-native-click],[data-retry]');
  if (!t || t.disabled) return;
  const d = t.dataset;
  if (d.mode) { if (d.mode !== S.q.mode) go({mode: d.mode, page: 1}); return; }
  if (d.period) {
    if (!periodOk(d.period)) { toast(S.allowed ? 'Movement over days is tracked for Lock only.' : 'Turn on community history in the Reimagined popup to see this.'); return; }
    S.period = d.period; try { localStorage.setItem('rhythiax_exodus_board_period', d.period); } catch (_) {}
    hideTip(); return refresh();
  }
  if (d.page) { go({page: Number(d.page)}); const el = $('.b-table'); if (el && el.getBoundingClientRect().top < 0) scrollTo({top: el.getBoundingClientRect().top + scrollY - 140, behavior: REDUCED ? 'auto' : 'smooth'}); return; }
  if (t.hasAttribute('data-mine')) { const pos = S.data?.userPosition; if (pos) go({page: Math.ceil(pos / (S.data.perPage || 50))}); return; }
  if (t.hasAttribute('data-retry')) return load();
  if (d.nativeClick && !ctx.clickNative(d.nativeClick)) toast('Rhythia is still loading. Try again in a moment.');
}, sig);
R.addEventListener('change', e => {
  if (e.target.id === 'b-inactive') go({inactive: e.target.checked, page: 1});
}, sig);

(async () => {
  const [allowed, me] = await Promise.all([Data.historyAllowed?.() ?? false, Data.signedIn().catch(() => null)]);
  if (ac.signal.aborted) return;
  S.allowed = Boolean(allowed); S.me = me;
  let saved = ''; try { saved = localStorage.getItem('rhythiax_exodus_board_period') || ''; } catch (_) {}
  S.period = PERIODS.some(([k]) => k === saved) ? saved : S.allowed ? '7d' : 'today';
  load();
})();
render();

return {
  state: () => ({}),
  idle: () => true,
  relayout() {},
  // The address changed inside the leaderboard (page, mode, country): load that view.
  page() { const q = parse(); if (urlOf(q) === urlOf(S.q)) return; S.q = q; load(); },
  destroy() { ac.abort(); hideTip(); },
};
};

RhythiaX.ExodusBoard.css = `
.b-me{display:flex;align-items:center;gap:14px;min-width:240px;padding:14px 18px;border-radius:6px;background:var(--panel);box-shadow:inset 0 0 0 1px var(--line)}
.b-me.out{flex-direction:column;align-items:flex-start;gap:10px;max-width:280px}
.b-me.out p{margin:0;color:var(--text-2)}
.b-me-av{width:52px;height:52px;border-radius:6px;flex:none;background:var(--panel-3) center/cover}
.b-me small{display:block;font-size:12.5px;color:var(--muted)}
.b-me strong{display:block;font-size:26px;font-weight:800;letter-spacing:-.02em;line-height:1.15}
.b-link{padding:0;border:0;background:none;color:var(--accent-2);font:inherit;font-weight:600;font-size:13px;cursor:pointer}
.b-link:hover{text-decoration:underline;text-underline-offset:3px}
[data-variant="lines"] .b-me{background:none;box-shadow:none;border-left:2px solid var(--rule-2);border-radius:0;padding:4px 0 4px 18px}
.b-bar{position:relative;z-index:20;display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:32px;padding-top:14px;padding-bottom:14px}
.b-bar::before,.b-bar::after{content:"";position:absolute;left:24px;right:24px;height:1px;background:var(--line)}
.b-bar::before{top:0}.b-bar::after{bottom:0}
.b-bar .pills{height:40px;padding:3px;align-items:stretch}
.b-bar .pills button{height:auto}
.b-bar .pills button[aria-disabled="true"]{opacity:.45}
.b-hls{margin-top:28px}
.b-hls-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px}
.b-hls-head h2{margin:0;font-size:17px;font-weight:700}
.b-hls-head h2 span{color:var(--muted);font-weight:500}
/* What moved on this page: the facts side by side between rules, on one panel in Floating. */
.b-hls-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}
[data-variant="float"] .b-hls-row{border-radius:var(--r);background:var(--panel);box-shadow:inset 0 0 0 1px var(--lift-edge),var(--lift)}
[data-variant="lines"] .b-hls-row{border-top:1px solid var(--rule);border-bottom:1px solid var(--rule)}
.b-hl{display:flex;flex-direction:column;gap:6px;min-width:0;padding:16px 20px;border-left:1px solid var(--line)}
.b-hl:first-child{border-left:0}
[data-variant="lines"] .b-hl{border-left-color:var(--rule)}
[data-variant="lines"] .b-hl:first-child{padding-left:2px}
.b-hl > small{font-size:12.5px;font-weight:600;color:var(--muted)}
.b-hl strong{font-size:20px;font-weight:800;letter-spacing:-.02em;line-height:1.1}
.b-hl strong.up{color:var(--good)}.b-hl strong.down{color:var(--bad)}
.b-hl > span{font-size:12.5px;color:var(--text-2)}
.b-hl p{margin:6px 0 0}
.b-hl-who{display:flex;align-items:center;gap:8px;min-width:0;font-size:14px}
.b-hl-who i{width:26px;height:26px;border-radius:50%;flex:none;background:var(--panel-3) center/cover}
.b-hl-who b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:650}
.b-hl-who:hover b{color:var(--accent-2)}
.b-race{display:flex;align-items:center;gap:8px;min-width:0}
.b-race > span{font-size:12px;color:var(--muted);flex:none}
.b-race .b-hl-who{flex:1 1 0}
.b-table{margin-top:28px}
.b-panel{padding:8px 12px;transition:opacity .2s}
.b-panel.busy{opacity:.6;transition:opacity .2s .35s}
.b-cols,.b-row{display:grid;grid-template-columns:52px 64px minmax(0,1fr) 120px 110px;align-items:center;gap:12px}
.b-cols.trend,.b-rows.trend .b-row{grid-template-columns:52px 64px minmax(0,1fr) 96px 120px 110px}
.b-cols{padding:10px 12px;font-size:12px;font-weight:600;color:var(--muted);border-bottom:1px solid var(--line)}
.b-cols span:nth-last-child(-n+2){text-align:right}
.b-row{position:relative;padding:9px 12px;border-radius:4px;transition:background-color .15s}
.b-row + .b-row{box-shadow:0 -1px 0 var(--line)}
.b-row:hover{background:rgba(var(--ink),.045)}
.b-row.me{background:var(--accent-soft)}
.b-row.sup{margin:3px 0;overflow:hidden;color:#fff;background:#141516}
.b-row.sup + .b-row,.b-row + .b-row.sup{box-shadow:none}
.b-row.sup::after{content:"";position:absolute;inset:0;border-radius:4px;box-shadow:inset 0 0 0 2px rgba(192,132,252,.3);pointer-events:none}
.b-row.sup > :not(.b-supbg){position:relative}
.b-row.sup .pc,.b-row.sup .pos:not(.p1):not(.p2):not(.p3){color:rgba(255,255,255,.75)}
.b-row.sup:hover .b-supbg img{filter:brightness(1.12)}
.b-supbg,.b-supbg img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:right;pointer-events:none}
.b-supbg img{transition:filter .15s}
.b-heart{height:20px;width:auto;flex:none;margin-left:2px}
.b-tt{width:20px;height:20px;flex:none;object-fit:contain}
.b-mvsk{display:inline-block;width:34px;height:12px;border-radius:2px;vertical-align:middle}
.b-spark.wait{height:12px;width:72px;border-radius:2px}
.b-row.sk{display:block;padding:14px 12px}
.b-row .pos{font-weight:750;font-size:15px;color:var(--muted);text-align:center}
.b-row .pos.p1{color:#e2b43a}.b-row .pos.p2{color:#b6c0cd}.b-row .pos.p3{color:#d08a5c}
[data-theme="white"] .b-row .pos.p1{color:#b7791f}[data-theme="white"] .b-row .pos.p2{color:#64748b}[data-theme="white"] .b-row .pos.p3{color:#b45309}
.b-mv{font-size:12.5px;font-weight:650;color:var(--muted)}
.b-mv.up{color:var(--good)}.b-mv.down{color:var(--bad)}.b-mv.none{opacity:.5}
.b-row .who{display:flex;align-items:center;gap:9px;min-width:0}
.b-row .who b{font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.b-row .av{width:30px;height:30px;border-radius:50%;flex:none;background:var(--panel-3) center/cover}
.b-flag{width:20px;border-radius:2px;flex:none}
.b-row .tag{flex:none;padding:1px 6px;border-radius:2px;font-size:11px;font-weight:700;color:var(--muted);box-shadow:inset 0 0 0 1px var(--line-2)}
.b-row .b-idle{flex:none;padding:1px 7px;border-radius:4px;font-size:11px;font-weight:650;color:var(--muted);background:rgba(var(--ink),.06);cursor:help}
.b-row:has(.b-idle) .av{opacity:.7}
.b-row .rp{text-align:right;font-weight:700}
.b-row .pc{text-align:right;color:var(--text-2)}
.b-spark{display:block;width:84px;height:24px;overflow:visible}
.b-spark path{fill:none;stroke:var(--muted);stroke-width:1.6;stroke-linejoin:round;stroke-linecap:round;vector-effect:non-scaling-stroke}
.b-spark.up path{stroke:var(--good)}.b-spark.down path{stroke:var(--bad)}
.b-spark.none{height:1px;width:40px;background:var(--line-2)}
.b-rows.anim .b-row{animation:hRise .45s var(--ease) both;animation-delay:calc(var(--i) * 18ms)}
.b-rows.anim .b-spark path{stroke-dasharray:200;stroke-dashoffset:200;animation:bDraw 1s var(--ease) .35s forwards}
@keyframes bDraw{to{stroke-dashoffset:0}}
.b-page.enter .b-bar{animation:exoEnter .6s var(--ease) .08s both}
.b-page.enter .b-hls{animation:exoEnter .6s var(--ease) .16s both}
[data-variant="lines"] .b-panel{padding:0}
@media (max-width:900px){.b-cols.trend,.b-rows.trend .b-row,.b-cols,.b-row{grid-template-columns:40px 52px minmax(0,1fr) 100px}.b-cols span:nth-child(4):not(:last-child),.b-row .b-spark,.b-row .pc,.b-cols span:last-child{display:none}.b-cols.trend span:nth-child(5){display:block}}
@media (max-width:560px){.b-me{width:100%}.b-bar .b-cp,.b-bar .b-cp-btn{width:100%}.b-bar .b-cp-pop{width:100%}.b-cols,.b-row{grid-template-columns:34px 44px minmax(0,1fr) 84px;gap:8px}.b-cols.trend,.b-rows.trend .b-row{grid-template-columns:34px 44px minmax(0,1fr) 84px}.b-row .tag,.b-row .b-flag{display:none}.b-hls-row{grid-template-columns:1fr 1fr}}
@media (prefers-reduced-motion:reduce){.b-rows.anim .b-row{animation:none!important}.b-rows.anim .b-spark path{stroke-dasharray:none;animation:none}}
`;
