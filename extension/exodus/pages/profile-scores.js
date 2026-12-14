// =============================================
// Reimagined for Rhythia — Exodus profile: scores
// =============================================
// The score lists (pinned, top, reigning and recent) with their search, filters, layouts and pages, the
// score menu, and the Scores page's chart of how the top plays add up to rhythm points.
// pages/profile.js makes this part at mount with its context c and draws what it returns.

var RhythiaX = RhythiaX || {};
RhythiaX.ExodusProfileParts = RhythiaX.ExodusProfileParts || {};

RhythiaX.ExodusProfileParts.scores = function mountProfileScores(c) {
'use strict';
// What this part takes from pages/profile.js.
const {R, D, U, SITE, ac, esc, fmt, onlineOffer, $, cssUrl, ico, ago, dayName, SPEED, GRADES, prepare, MODES, ACCOUNT, S, pinnedScores, SCORES_ALL, wantArt, plural} = c;

/* ── Scores ── */
const MOD_LABEL = {mirrorxy:'Mirror XY', mirrorx:'Mirror X', mirrory:'Mirror Y', ghost:'Ghost', hardrock:'Hard Rock', nofail:'No Fail', suddendeath:'Sudden Death',
  autorestart:'Auto Restart', chaos:'Chaos', hidden:'Hidden', flashlight:'Flashlight', spin:'Spin', fade:'Fade', vr:'VR', '360':'360', easy:'Easy', perfect:'Perfect'};
const modKey = m => { const k = String(m).toLowerCase().replace(/^mod[_\s-]*/, '').replace(/[\s_-]+/g, ''); return k === 'mirror' ? 'mirrorx' : k; };
// Mirror X + Mirror Y is shown as Mirror XY, as on Rhythia.
const modsOf = s => { const ks = [...new Set((s.mods || []).map(modKey))], x = ks.indexOf('mirrorx'), y = ks.indexOf('mirrory');
  if (x >= 0 && y >= 0) { ks.splice(Math.max(x, y), 1); ks.splice(Math.min(x, y), 1, 'mirrorxy'); } return ks; };
const SPEED_ICON = {'1.45': 'plusplusplusplus', '1.35': 'plusplusplus', '1.25': 'plusplus', '1.15': 'plus', '0.87': 'minus', '0.80': 'minusminus', '0.75': 'minusminusminus'};
const modChips = s => {
  const out = [];
  if (s.speedKey !== '1.00') out.push(`<span class="mc spdc" style="--c:${SPEED[s.speedKey] || 'var(--sp100)'}" data-tip="<b>Speed ${s.speedKey}×</b><small>Mod</small>">${SPEED_ICON[s.speedKey] ? `<img src="${SITE}/modspeed${SPEED_ICON[s.speedKey]}.png" alt="${s.speedKey}×">` : `${s.speedKey}×`}</span>`);
  for (const k of modsOf(s)) { const l = MOD_LABEL[k] || k; out.push(`<span class="mc" data-tip="<b>${esc(l)}</b><small>Mod</small>"><img src="${SITE}/mod${k}.png" alt="${esc(l)}" data-fb="b"></span>`); }
  return out.length ? `<span class="mods">${out.join('')}</span>` : '';
};
// The orders a list can be shown in, each with its words for both ways: choosing the order in use again turns it
// round (S.sortRev). '' keeps Rhythia's (the top by weighted RP, recent plays newest first); 'near' needs the
// players near the rank. SORT_BY holds each order's comparison one way and the other.
const SORTS = [['', 'Default order', ['Default order', 'Default order, reversed']], ['date', 'Date', ['Newest first', 'Oldest first']],
  ['acc', 'Accuracy', ['Accuracy: high to low', 'Accuracy: low to high']], ['rp', 'RP', ['Most RP first', 'Least RP first']], ['stars', 'Star rating', ['Hardest first', 'Easiest first']]];
const NEAR_SORT = ['near', 'Room to improve', ['Most room to improve', 'Best against players nearby']];
const both = cmp => [cmp, (a, b) => cmp(b, a)];
const SORT_BY = {date: both((a, b) => b.created_at.localeCompare(a.created_at)), acc: both((a, b) => b.acc - a.acc), rp: both((a, b) => b.raw - a.raw), stars: both((a, b) => b.stars - a.stars),
  // Plays without a place stay last either way.
  // Plays with a Play again answer first, by what it adds.
  near: [(a, b) => { const x = againOf(a), y = againOf(b); return x || y ? (!x ? 1 : !y ? -1 : betGain(y) - betGain(x) || y.options[0].gain - x.options[0].gain) : (nearShare(near(a)) ?? 2) - (nearShare(near(b)) ?? 2); },
    (a, b) => (nearShare(near(b)) ?? -1) - (nearShare(near(a)) ?? -1)]};
// Map types from the history service, as Playstyle has them (ExodusData.mapStyles, kept for a year). A list's
// maps are asked for only once a type is chosen; without online history the filter offers it instead.
const KINDS = Object.entries(RhythiaX.GameTerms.TYPES).map(([k, [name]]) => [k, name]);
// tried: maps asked for in the last 10 minutes that got no answer (history off, the service refused or failed), so a
// redraw does not ask for them again at once.
const STY = {map: new Map(), tried: new Map(), busy: false, done: 0, total: 0};
const TRY_AGAIN = 10 * 60 * 1000;
const triedLately = id => Date.now() - (STY.tried.get(id) || 0) < TRY_AGAIN;
const ofKind = (s, k) => { const st = STY.map.get(s.songId); return Boolean(st) && (k === 'quantum' ? st.quantum : st.kind === k); };
function readKinds(list) {
  const Data = RhythiaX.ExodusData, ids = [...new Set(list.map(s => s.songId))];
  for (const [id, st] of Data.storedStyles(ids.filter(id => !STY.map.has(id)))) STY.map.set(id, st);
  const todo = ids.filter(id => !STY.map.has(id) && !triedLately(id));
  if (!todo.length || STY.busy) return;
  STY.busy = true; STY.done = 0; STY.total = todo.length;
  const redraw = () => { const b = $('#score-body'); if (b && S.kind) b.innerHTML = scoreBody(false); };
  Data.mapStyles(todo, ac.signal, (done, total) => { STY.done = done; STY.total = total; redraw(); })
    .then(map => { for (const [id, st] of map) STY.map.set(id, st); }, () => {})
    .finally(() => {
      STY.busy = false;
      if (ac.signal.aborted) return;
      const at = Date.now(); for (const id of todo) if (!STY.map.has(id)) STY.tried.set(id, at);
      redraw();
    });
}
/* ── Players ranked near this one ── */
// The history server's compare answer: players ranked from half the rank above to half again below, each group
// as its middle player (no names), and for every map of the top where this player sits among them. Read once
// per profile and mode, with online history only; the Scores page asks for it.
const CMP = {key: '', data: null, reason: '', busy: false};
const CMP_MODE = {normal: 'lock', spin: 'spin', vr: 'vr'};
const cmpKey = () => `${U.id}:${CMP_MODE[S.mode]}`;
function loadNear() {
  const key = cmpKey();
  if (CMP.key === key || CMP.busy) return;
  CMP.busy = true;
  RhythiaX.ExodusData.compare(U.id, CMP_MODE[S.mode], ac.signal)
    .then(d => { CMP.data = d?.available && d.band?.above && d.band?.below && d.summary ? d : null; CMP.reason = d?.reason || (d ? '' : 'unread'); }, () => { CMP.data = null; CMP.reason = 'unread'; })
    .finally(() => {
      CMP.key = key; CMP.busy = false; if (ac.signal.aborted) return;
      nearToAtlas();
      const el = $('#near'); if (el) { el.innerHTML = nearSection(); el.hidden = !el.innerHTML; el.classList.add('in'); }
      c.redrawScores?.();
    });
}
// With Install in Atlas on and Atlas connected, the player's own Lock top as compared here goes to Atlas (by map
// hash: place, how many, level, the middle player's RP and accuracy), shown in its map details while it runs.
function nearToAtlas() {
  if (!CMP.data || S.viewer !== 'owner' || S.mode !== 'normal' || RhythiaX.ExodusPrefs?.modules?.atlasLinks !== true) return;
  const byId = new Map(MODES.normal.top.map(s => [String(s.id), s]));
  const maps = (CMP.data.scores || []).map(x => {
    const s = byId.get(String(x.scoreId));
    return s?.beatmapHash && x.place ? {hash: s.beatmapHash, place: x.place, of: x.of, level: x.level, rpMid: x.all?.rpMedian, accMid: x.all?.accMedian} : null;
  }).filter(Boolean);
  if (maps.length) chrome.runtime.sendMessage({type: 'rhythiax-atlas-near', maps}).catch(() => {});
}
// The popup's Near your rank switch (modules.nearRank): off asks nothing and shows none of it. Its On each play
// (options.nearRank.onPlays) is the nearby values and bar on each play; the order and filter stay without it.
const nearOn = () => RhythiaX.ExodusPrefs?.modules?.nearRank !== false;
// Only on the Scores page: the profile's own score list keeps its usual cards.
const nearReady = () => nearOn() && S.section === 'scores' && Boolean(CMP.data) && CMP.key === cmpKey() && S.list === 'top';
const nearPlays = () => nearReady() && RhythiaX.ExodusPrefs?.nearOnPlays !== false;
let nearById = {key: '', map: new Map()};
const near = s => {
  if (!nearReady()) return undefined;
  if (nearById.key !== CMP.key || nearById.data !== CMP.data) nearById = {key: CMP.key, data: CMP.data, map: new Map((CMP.data.scores || []).map(x => [String(x.scoreId), x]))};
  return nearById.map.get(String(s.id));
};
const ordinal = n => { const t = n % 100, u = n % 10; return fmt(n) + (t > 10 && t < 14 ? 'th' : u === 1 ? 'st' : u === 2 ? 'nd' : u === 3 ? 'rd' : 'th'); };
// The share of nearby players this play is ahead of, 0 to 1 (null without a place).
const nearShare = x => (x?.place && x.of > 1 ? (x.of - x.place) / (x.of - 1) : null);
const NEAR_SETS = {below: 'Players below score higher', at: 'Between the two groups', above: 'You beat players above', none: 'Not compared'};
// What each nearby set means, by the history service's rule: the play's RP against the middle player of the
// group ranked just below and just above, on maps at least 5 of each group played.
const NEAR_HINTS = {
  below: own => `${own ? 'Your' : 'This player’s'} RP is under what the middle player ranked below got.`,
  at: own => `${own ? 'Your' : 'This player’s'} RP is between the middle players below and above.`,
  above: own => `${own ? 'Your' : 'This player’s'} RP matches or beats the middle player ranked above.`,
  none: () => 'Fewer than 5 players on each side played the map.',
};
// The order menu (core/kit.js menuSelect); it fires 'change' on its button, also when the order in use is chosen again.
const MN = RhythiaX.ExodusKit.menuSelect(R, {signal: ac.signal});
// Map type counts only once every play's map type is known (online history on and read), so none reads 0 by mistake.
const kindsKnown = lists => (!S.offline || S.basic) && searched(lists).every(s => STY.map.has(s.songId) || triedLately(s.songId));
// Under a value: the middle player near the rank on the same map (accuracy only at the same speed).
const nearMid = (v, digits, suffix = '') => (v == null ? '' : `<small class="nd">nearby ${fmt(v, digits)}${suffix}</small>`);
const accDelta = (s, x) => nearMid(x?.all?.accMedian, 2, '%');
const missDelta = (s, x) => nearMid(x?.all?.missesMedian, 0);
const rpDelta = (s, x) => nearMid(x?.all?.rpMedian, 0);
// One map: how many players near the rank with this map this play is ahead of, as a bar.
function nearLine(s) {
  const x = near(s);
  if (!x?.place) return '<div class="nl none"><span class="nl-bar"><i style="width:0"></i></span><span class="nl-cap">Too few players nearby</span></div>';
  const others = x.of - 1, beaten = x.of - x.place, a = x.above, b = x.below, acc = v => (v == null ? '—' : `${fmt(v, 2)}%`);
  const tip = `<b>Better than ${fmt(beaten)} of ${fmt(others)} players near ${S.viewer === 'owner' ? 'your' : 'this'} rank</b><small>${fmt(x.place - 1)} of them score higher on this map</small>`
    + `<small>Above (${fmt(a.players)}): ${fmt(a.rpMedian)} RP · ${acc(a.accMedian)} · ${fmt(a.missesMedian)} misses</small>`
    + `<small>Below (${fmt(b.players)}): ${fmt(b.rpMedian)} RP · ${acc(b.accMedian)} · ${fmt(b.missesMedian)} misses</small>`
    + (x.speeds?.length ? `<small>Most play it at ${esc(x.speeds[0].speed)}× (${fmt(x.speeds[0].above + x.speeds[0].below)} of ${fmt(others)})</small>` : '');
  return `<div class="nl" data-tip="${tip}"><span class="nl-bar"><i style="width:${(beaten / (others || 1) * 100).toFixed(1)}%"></i></span>
    <span class="nl-cap num">Better than <b>${fmt(beaten)}</b> of ${fmt(others)}</span></div>`;
}
/* ── Play again: what another try of a top map can add ── */
// Insight's model of the Lock top (ExodusData.insight): for some maps, how much RP a faster or cleaner play adds
// to the total and how often a try passes. Matched to a play by its map's page number; read once per profile.
const AG = {key: '', byMap: null, busy: false};
function loadAgain() {
  const key = String(U.id);
  if (AG.key === key || AG.busy) return;
  AG.busy = true;
  RhythiaX.ExodusData.insight(U.id, ac.signal)
    .then(d => { AG.byMap = d?.available && d.again?.length ? new Map(d.again.map(m => [Number(m.id), m])) : null; }, () => { AG.byMap = null; })
    .finally(() => { AG.key = key; AG.busy = false; if (!ac.signal.aborted && S.sort === 'near') c.redrawScores?.(); });
}
const againOf = s => (S.mode === 'normal' && AG.byMap ? AG.byMap.get(Number((D.meta || {})[s.songId]?.mapId)) : undefined);
const betOf = m => m.options.find(o => o.key === m.bet);
const betGain = m => betOf(m)?.gain || 0;
const AGAIN_OPTION = {reach: 'Faster', stretch: 'Faster, a stretch', cleaner: 'Same speed, cleaner'};
// The best bet in one line (without one, the surest option), every option on hover.
function againLine(m) {
  const o = betOf(m) || m.options.reduce((a, b) => (b.try1 > a.try1 ? b : a));
  const at = o.speed === m.best.speed ? `with ~${fmt(o.misses)} misses` : `at ${fmt(o.speed, 2)}×`;
  const tip = `<b>Best here: ${fmt(m.best.rp)} RP at ${fmt(m.best.speed, 2)}×, ${fmt(m.best.misses)} misses</b>`
    + m.options.map(x => `<small>${AGAIN_OPTION[x.key]}: +${fmt(x.gain)} RP to the total at ${fmt(x.speed, 2)}×, ~${fmt(x.misses)} misses. ${fmt(x.try1)}% a try, ${fmt(x.try3)}% in 3 tries</small>`).join('')
    + (m.bet ? '' : '<small>No easy pick: going faster needs a good day.</small>');
  return `<div class="why"><span data-tip="${tip}"><b class="num">+${fmt(o.gain)} RP</b> ${at} · ${fmt(o.try1)}% a try</span></div>`;
}
// Most room to improve without a Play again answer: up to two reasons under each play, from the play itself, the player's own top and the
// players near the rank. Low RP: under 80% of the middle RP of the top's plays at the same half star (4 or more).
const OLD_MS = 180 * 864e5;
let rpLevels = {top: null, at: new Map()};
function levelRp(s) {
  const top = MODES[S.mode].top;
  if (rpLevels.top !== top) {
    const by = new Map();
    for (const t of top) { if (!(t.stars > 0)) continue; const k = Math.round(t.stars * 2) / 2; if (!by.has(k)) by.set(k, []); by.get(k).push(t.raw); }
    const mid = l => { const v = l.slice().sort((a, b) => a - b), h = v.length >> 1; return v.length % 2 ? v[h] : (v[h - 1] + v[h]) / 2; };
    rpLevels = {top, at: new Map([...by].filter(([, l]) => l.length >= 4).map(([k, l]) => [k, mid(l)]))};
  }
  return s.stars > 0 ? rpLevels.at.get(Math.round(s.stars * 2) / 2) : undefined;
}
function reasons(s) {
  const x = near(s), out = [], speed = Number(s.speedKey), common = Number(x?.speeds?.[0]?.speed);
  if (common > speed + .001) out.push([S.viewer === 'owner' ? 'Most near you play it faster' : 'Most nearby play it faster', `<b>Most play it at ${esc(x.speeds[0].speed)}×</b><small>${fmt(x.speeds[0].above + x.speeds[0].below)} of the players nearby, against ${esc(s.speedKey)}× here</small>`]);
  else if (speed < 1) out.push(['Played slower', `<b>Played at ${esc(s.speedKey)}×</b><small>The same map at 1× or faster gives more RP</small>`]);
  if (!s.fc && s.misses >= 1 && s.misses <= 5) out.push(['Close to full combo', `<b>${fmt(s.misses)} ${s.misses === 1 ? 'miss' : 'misses'}</b><small>A full combo raises the RP of this map</small>`]);
  const lv = levelRp(s);
  if (lv && s.raw < lv * .8) out.push(['Low RP for its stars', `<b>${fmt(s.raw)} RP</b><small>The top's plays at ★ ${fmt(Math.round(s.stars * 2) / 2, 1)} give ${fmt(lv)} RP in the middle</small>`]);
  const at = Date.parse(s.created_at);
  if (at && Date.now() - at > OLD_MS) out.push(['Over 6 months old', `<b>Set ${esc(ago(s.created_at))}</b><small>Played better since, a new try may go higher</small>`]);
  return out.slice(0, 2);
}
const whyLine = s => {
  if (S.sort !== 'near' || S.sortRev || !nearReady()) return '';
  const m = againOf(s);
  if (m) return againLine(m);
  const w = reasons(s);
  return w.length ? `<div class="why">${w.map(([l, tip]) => `<span data-tip="${tip}">${l}</span>`).join('')}</div>` : '';
};
const sug = {i: -1, items: []};
const mark = (v, q) => { const i = v.toLowerCase().indexOf(q); return i < 0 ? esc(v) : esc(v.slice(0, i)) + '<mark>' + esc(v.slice(i, i + q.length)) + '</mark>' + esc(v.slice(i + q.length)); };
function suggest(raw) {
  const box = $('#suggest'); if (!box) return;
  const q = raw.trim().toLowerCase();
  const src = filtered().lists[S.list], seen = new Map();
  if (q) for (const s of src) for (const [v, kind] of [[s.beatmapTitle, 'Map'], [s.mapper, 'Mapper']]) {
    if (!v || !v.toLowerCase().includes(q)) continue;
    const k = kind + v; seen.has(k) ? seen.get(k).n++ : seen.set(k, {v, kind, s, n: 1});
  }
  sug.items = [...seen.values()].sort((a, b) => a.v.toLowerCase().indexOf(q) - b.v.toLowerCase().indexOf(q) || b.n - a.n).slice(0, 6);
  sug.i = -1;
  box.hidden = !sug.items.length || (sug.items.length === 1 && sug.items[0].v.toLowerCase() === q);
  box.innerHTML = sug.items.map((o, i) => `<button type="button" role="option" data-suggest="${i}">${o.kind === 'Map' ? `<i style="background-image:${cssUrl(o.s.thumb)}"></i>` : `<i class="who">${ico('user')}</i>`}<span>${mark(o.v, q)}</span><small>${o.kind === 'Map' ? 'Map' : `Mapper · ${o.n} score${o.n > 1 ? 's' : ''}`}</small></button>`).join('');
}
function pickSuggestion(i) {
  const o = sug.items[Number(i)]; if (!o) return;
  S.q = o.v; S.page = 1; const q = $('#q'); q.value = o.v; $('#suggest').hidden = true;
  $('#score-body').innerHTML = scoreBody(true);
}

function row(s, kind, i) {
  const top = kind === 'top', nx = top && nearPlays() ? near(s) : null;
  return `<div class="row" style="--img:${cssUrl(s.img || s.thumb)};--i:${i}">
    <span class="pos num">${top ? s.pos : ''}</span>
    <span class="thumb" style="background-image:${cssUrl(s.thumb)}"></span>
    <div class="map"><a href="/score/${encodeURIComponent(s.id)}" title="${esc(s.beatmapTitle)}">${esc(s.beatmapTitle)}</a>
      <div class="meta-line">${modChips(s)}${s.mapper ? `<span>by <b>${esc(s.mapper)}</b></span>` : ''}${s.stars ? `<span class="num">★ ${fmt(s.stars, 2)}</span>` : ''}<span>${ago(s.created_at)}</span></div>${top ? whyLine(s) : ''}</div>
    <div class="stats">
      <span class="grade ${s.grade === 'SS' ? 'ss' : ''}" style="--c:var(--g-${s.grade})">${s.grade}</span>
      <span class="v num">${fmt(s.acc, 2)}%${nx ? accDelta(s, nx) : ''}</span>
      ${s.fc ? `<span class="v fc">FC${nx ? missDelta(s, nx) : ''}</span>` : `<span class="v miss num">${fmt(s.misses)}${nx ? missDelta(s, nx) : ''}</span>`}
      <span class="v raw num">${fmt(s.raw)}${nx ? rpDelta(s, nx) : ''}</span>
      ${top ? `<span class="v w num">${fmt(s.weighted)}<small>${s.weight}%</small></span>` : `<span class="v none">—</span>`}
      ${top && nearPlays() ? nearLine(s) : ''}
    </div>
    <button class="iconbtn" type="button" aria-label="Score actions" aria-haspopup="menu" data-menu="${s.id}">${ico('more')}</button>
  </div>`;
}
// Scores on one page in each layout: on the profile, then on the full Scores page.
const PER = {list: [10, 25], grid: [9, 18], compact: [20, 50]};
// Compact: one line a score, the numbers in straight columns.
function line(s, kind, i) {
  const top = kind === 'top';
  return `<div class="cline" style="--i:${i}">
    <span class="pos num">${top ? s.pos : ''}</span>
    <span class="grade ${s.grade === 'SS' ? 'ss' : ''}" style="--c:var(--g-${s.grade})">${s.grade}</span>
    <span class="thumb" style="background-image:${cssUrl(s.thumb)}"></span>
    <span class="map"><a href="/score/${encodeURIComponent(s.id)}" title="${esc(s.beatmapTitle)}">${esc(s.beatmapTitle)}</a>${s.mapper ? `<small>${esc(s.mapper)}</small>` : ''}</span>
    <span class="cmods">${modChips(s)}</span>
    <span class="v st num">${s.stars ? `★ ${fmt(s.stars, 2)}` : ''}</span>
    <span class="v acc num">${fmt(s.acc, 2)}%</span>
    ${s.fc ? '<span class="v fc">FC</span>' : `<span class="v miss num">${fmt(s.misses)}</span>`}
    <span class="v raw num">${fmt(s.raw)}</span>
    <span class="v w num">${top ? `${fmt(s.weighted)}<small>${s.weight}%</small>` : ''}</span>
    <span class="ago">${ago(s.created_at)}</span>
    <button class="iconbtn" type="button" aria-label="Score actions" aria-haspopup="menu" data-menu="${s.id}">${ico('more')}</button>
  </div>`;
}
function tile(s, kind, i) {
  const nx = kind === 'top' && nearPlays() ? near(s) : null;
  return `<article class="tile" style="--i:${i}"><div class="art" style="background-image:${cssUrl(s.img || s.thumb)}">${kind === 'top' ? `<span class="pos num">#${s.pos}</span>` : ''}<span class="grade" style="--c:var(--g-${s.grade})">${s.grade}</span><button class="iconbtn" type="button" aria-label="Score actions" aria-haspopup="menu" data-menu="${s.id}">${ico('more')}</button></div>
    <div class="body"><div class="map"><a href="/score/${encodeURIComponent(s.id)}" title="${esc(s.beatmapTitle)}">${esc(s.beatmapTitle)}</a>
      <div class="meta-line">${modChips(s)}${s.mapper ? `<span>by ${esc(s.mapper)}</span>` : ''}<span>${ago(s.created_at)}</span></div>${kind === 'top' ? whyLine(s) : ''}</div>
    <dl><div><dt>Accuracy</dt><dd class="v num">${fmt(s.acc, 2)}%${nx ? accDelta(s, nx) : ''}</dd></div><div><dt>Misses</dt><dd class="v ${s.fc ? 'fc' : 'miss'} num">${s.fc ? 'FC' : fmt(s.misses)}${nx ? missDelta(s, nx) : ''}</dd></div>
      <div><dt>${kind === 'top' && !nx ? 'Weighted' : 'RP'}</dt><dd class="v w num" ${nx ? `data-tip="<b>${fmt(s.weighted)} weighted</b><small>${s.weight}% of ${fmt(s.raw)} RP</small>"` : ''}>${fmt(kind === 'top' && !nx ? s.weighted : s.raw)}${nx ? rpDelta(s, nx) : ''}</dd></div></dl>${kind === 'top' && nearPlays() ? `<div class="tile-near">${nearLine(s)}</div>` : ''}</div></article>`;
}
// Each filter as a test of one play, in the order they apply, so a menu can count what each of its choices
// would leave with the other filters kept.
const TESTS = {
  grade: (s, v) => s.grade === v,
  speed: (s, v) => s.speedKey === v,
  mod: (s, v) => (v === 'none' ? !(s.mods || []).length : (s.mods || []).some(m => modKey(m) === v)),
  kind: (s, v) => ofKind(s, v),
  nearSet: (s, v) => (v === 'none' ? !near(s)?.place : near(s)?.level === v),
};
const inUse = k => Boolean(S[k]) && (k !== 'nearSet' || nearReady());
const listsOf = m => ({top: m.top, reign: m.reign, recent: dayOn() ? dayList() : m.recent, pinned: S.mode === 'normal' ? pinnedScores() : []});

/* ── Recent: the plays of one day ── */
// The history service keeps every Lock play of the top 5,000 from 30 November 2026. A day picked in Recent is the
// viewer's own calendar day: what of it is in Rhythia's Recent (the player's last 100 plays, so every play when there
// are fewer) comes from there, the rest from the service by UTC day, so the service never learns the viewer's time zone.
// ONE: day -> {state: busy, off (no online history), none (not recorded), failed or done, plays}.
const FIRST_DAY = '2026-11-30';
const ONE = new Map();
const dayOn = () => Boolean(S.day) && S.mode === 'normal';
// The picked day's plays ready to draw, made again only when map art has come in (updateMeta gives D.meta anew).
function dayList() {
  const one = ONE.get(S.day);
  if (!one) return [];
  if (one.meta !== D.meta) Object.assign(one, {meta: D.meta, list: prepare(one.plays)});
  return one.list;
}
const pad2 = n => String(n).padStart(2, '0');
const localDay = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const dayLabel = day => dayName(day, {day: 'numeric', month: 'long'});
// A play the service kept, in the shape of Rhythia's own score lists.
const fromService = p => ({id: p.id, songId: p.key, beatmapHash: p.hash, beatmapTitle: p.title || '', beatmapNotes: p.notes || 0,
  beatmapDifficulty: p.difficulty, awarded_sp: p.rp || 0, speed: p.speed || 1, misses: p.misses || 0, passed: p.passed,
  mods: p.mods || [], created_at: new Date(p.playedAt).toISOString(), replay_url: p.replay});
async function readDay(day) {
  const [y, mo, d] = day.split('-').map(Number), from = new Date(y, mo - 1, d), to = new Date(y, mo - 1, d + 1);
  const inDay = s => { const t = Date.parse(s.created_at); return t >= from && t < to; };
  const last = D.scores.lastDay || [], recent = last.filter(inDay), utcDays = [];
  const seen = last.length >= 100 ? Math.min(...last.map(s => Date.parse(s.created_at))) : -Infinity, end = Math.min(+to, seen);
  for (let t = Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()); +from < end && t < end; t += 864e5) {
    const utc = new Date(t).toISOString().slice(0, 10);
    if (utc >= FIRST_DAY) utcDays.push(utc);
  }
  if (!utcDays.length) return {state: 'done', plays: recent};
  const answers = await Promise.all(utcDays.map(d => RhythiaX.ExodusData.dayPlays(U.id, d, ac.signal)));
  if (answers.some(a => a?.reason === 'off')) return {state: 'off', plays: []};
  if (answers.some(a => !a)) return {state: 'failed', plays: []};
  if (answers.some(a => a.recorded !== true || !Array.isArray(a.plays))) return {state: 'none', plays: []};
  const byId = new Map([...answers.flatMap(a => a.plays.map(fromService)), ...recent].filter(inDay).map(s => [String(s.id), s]));
  return {state: 'done', plays: [...byId.values()].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))};
}
// Only the list part, its counts on the Recent tab and the filter bar, and the × change, so the date field keeps the
// focus while typing.
function drawDay() {
  const b = $('#score-body'), n = $('[data-list="recent"] .num'), f = $('.fbar .cap'), x = $('#sc-day-x');
  if (b) b.innerHTML = scoreBody(false);
  if (n) n.textContent = fmt(listsOf(MODES[S.mode]).recent.length);
  if (f) f.textContent = plural(filtered().list.length, 'play');
  if (x) x.hidden = !S.day;
}
function pickDay(value) {
  const day = /^\d{4}-\d{2}-\d{2}$/.test(value) && value >= FIRST_DAY && value <= localDay(new Date()) ? value : '';
  if (value && !day) return; // a date still being typed
  if (day === S.day && ONE.get(day)?.state !== 'failed') return;
  S.day = day; S.page = 1;
  if (day && !['busy', 'done', 'none'].includes(ONE.get(day)?.state)) {
    ONE.set(day, {state: 'busy', plays: []});
    readDay(day).then(r => { ONE.set(day, r); if (!ac.signal.aborted && S.day === day) drawDay(); });
  }
  drawDay();
}
// A restored view (a quiet refresh) reads its day again.
if (S.day) { const day = S.day; S.day = ''; pickDay(day); }
R.addEventListener('input', e => { if (e.target.id === 'sc-day') pickDay(e.target.value); }, {signal: ac.signal});
R.addEventListener('click', e => {
  const t = e.target.closest?.('#sc-day-x,[data-day-retry]');
  if (!t) return;
  if (t.id === 'sc-day-x') { const f = $('#sc-day'); if (f) f.value = ''; pickDay(''); f?.focus({focusVisible: e.detail === 0}); }
  else pickDay(S.day);
}, {signal: ac.signal});
function dayNote(total) {
  const one = dayOn() && S.list === 'recent' ? ONE.get(S.day) : null, label = dayLabel(S.day || FIRST_DAY);
  if (!one || (one.state === 'done' && total)) return '';
  if (one.state === 'off') return onlineOffer('Earlier days come from online history.');
  if (one.state === 'failed') return `<div class="panel empty"><b>Could not load ${label}</b>Reimagined’s history service did not answer.<div style="margin-top:14px"><button class="btn" type="button" data-day-retry>Try again</button></div></div>`;
  return `<div class="panel empty"><b>${one.state === 'busy' ? `Loading ${label}…` : one.state === 'none' ? `${label} was not recorded` : `No plays on ${label}`}</b>${one.state === 'none' ? 'Online history keeps the plays of the top 5,000.' : ''}</div>`;
}
function searched(lists) {
  const list = lists[S.list];
  if (!S.q) return list;
  const q = S.q.toLowerCase();
  return list.filter(s => s.beatmapTitle.toLowerCase().includes(q) || s.mapper.toLowerCase().includes(q));
}
// read: ask for the map types the Map type filter needs (counting never does, so it sends nothing).
function applyFilters(list, skip, read) {
  for (const k of Object.keys(TESTS)) {
    if (k === skip || !inUse(k)) continue;
    if (k === 'kind' && read) readKinds(list);
    list = list.filter(s => TESTS[k](s, S[k]));
  }
  return list;
}
// How many plays each value of one filter leaves; '' (all) is every play the other filters leave.
function countsFor(key, lists) {
  const pool = applyFilters(searched(lists), key, false);
  return v => (v === '' ? pool.length : pool.filter(s => TESTS[key](s, v)).length);
}
function filtered() {
  const m = MODES[S.mode], lists = listsOf(m);
  let list = applyFilters(searched(lists), null, true);
  const by = SORT_BY[S.sort];
  if (!S.sort) { if (S.sortRev) list = list.slice().reverse(); }
  else if (by && (S.sort !== 'near' || nearReady())) {
    if (S.sort === 'near' && S.mode === 'normal') loadAgain();
    list = list.slice().sort(by[S.sortRev ? 1 : 0]);
  }
  return {m, lists, list, total: lists[S.list].length};
}
function scoreBody(anim) {
  const {m, lists, list, total} = filtered();
  const note = dayNote(total);
  if (note) return note;
  const full = S.section === 'scores', per = PER[S.view][full ? 1 : 0], pages = Math.max(1, Math.ceil(list.length / per)); S.page = Math.min(S.page, pages);
  const shown = list.slice((S.page - 1) * per, S.page * per);
  wantArt(shown);
  const busy = Boolean(S.kind && STY.busy);
  const reading = S.kind && S.offline && !S.basic ? onlineOffer('Map types come from online history: Reimagined’s history service reads each map.')
    : busy ? `<p class="cap kinds-load" role="status">${S.basic ? 'Reading map files for their types' : 'Asking for map types'}: <b class="num">${fmt(STY.done)} of ${fmt(STY.total)}</b></p>`
    : S.kind && S.basic ? `<p class="cap kinds-load" data-tip="<b>Approximate</b><small>${RhythiaX.ExodusKit.BASIC_TIP}</small>">Map types worked out in this browser: approximate, without Techs.</p>` : '';
  const body = !shown.length ? `${reading}<div class="panel empty"><b>${busy ? 'Reading map types…' : total ? 'No scores match' : `No ${S.list === 'reign' ? 'reigning' : S.list} scores in ${m.label}`}</b>${total && !busy ? 'Try clearing the search or filters.' : ''}</div>`
    : S.view === 'grid' ? `${reading}<div class="tiles ${anim ? 'anim' : ''}">${shown.map((s, i) => tile(s, S.list, i)).join('')}</div>`
    : S.view === 'compact' ? `${reading}<div class="list-panel panel"><div class="ccols" aria-hidden="true"><span>#</span><span></span><span></span><span>Map</span><span>Mods</span><span>Stars</span><span>Accuracy</span><span>Misses</span><span>RP</span><span>${S.list === 'top' ? 'Weighted' : ''}</span><span>Played</span><span></span></div>
       <div class="crows ${anim ? 'anim' : ''}">${shown.map((s, i) => line(s, S.list, i)).join('')}</div></div>`
    : `${reading}<div class="list-panel panel ${nearPlays() ? 'near' : ''}"><div class="cols" aria-hidden="true"><span>#</span><span></span><span>Map</span><span>Grade</span><span>Accuracy</span><span>Misses</span><span>RP</span><span>${S.list === 'top' ? 'Weighted' : ''}</span>${nearPlays() ? `<span data-tip="<b>Nearby</b><small>The middle player of those ranked near ${S.viewer === 'owner' ? 'you' : 'this player'} who have the map in their top 100</small>">Nearby</span>` : ''}<span></span></div>
       <div class="rows ${anim ? 'anim' : ''}">${shown.map((s, i) => row(s, S.list, i)).join('')}</div></div>`;
  return body + RhythiaX.ExodusKit.pager(S.page, pages, '', {perPage: per, total: list.length});
}
// The filters: one Filters button opening a panel where each choice says how many plays it leaves (a choice is
// cleared by choosing it again), and what is in use as chips under the bar, each with its own ×. Speed is one of
// the mods there, beside the others.
let filtersOpen = false;
function filterGroups(lists) {
  const own = S.viewer === 'owner', whose = own ? 'your' : 'this player’s';
  // A filter in use always has its choice, so the panel never hides it (a restored view, fresh data).
  const speeds = [...new Set([...lists[S.list].map(s => s.speedKey), ...(S.speed ? [S.speed] : [])])].sort((a, b) => b - a);
  const mods = [...new Set([...lists[S.list].flatMap(s => (s.mods || []).map(modKey)), ...(S.mod && S.mod !== 'none' ? [S.mod] : [])])].sort();
  return [
    {key: 'grade', label: 'Grade', opts: GRADES.map(g => ({v: g, l: g}))},
    {key: 'speed', label: 'Mods', opts: speeds.map(k => ({v: k, l: `${k}×`}))},
    {key: 'mod', label: '', opts: [{v: 'none', l: 'No mods'}, ...mods.map(k => ({v: k, l: MOD_LABEL[k] || k}))]},
    {key: 'kind', label: 'Map type', opts: KINDS.filter(([v]) => !(S.basic && v === 'tech')).map(([v, l]) => ({v, l})), counted: kindsKnown(lists)},
    ...(nearReady() ? [{key: 'nearSet', label: `Near ${whose} rank`, opts: Object.entries(NEAR_SETS).map(([v, l]) => ({v, l, tip: NEAR_HINTS[v](own)}))}] : []),
  ];
}
// What a filter in use is called on its chip.
const chipLabel = (g, v) => (g.key === 'grade' ? `Grade ${v}` : g.opts.find(o => o.v === v)?.l || v);
function filtersPanel(lists, groups) {
  const rows = groups.filter(g => g.opts.length).map(g => {
    const n = g.counted === false ? null : countsFor(g.key, lists);
    return `<div class="fl-g"><span class="fl-l">${esc(g.label)}</span><div class="fl-c">${g.opts.map(o => {
      const k = n ? n(o.v) : null, on = S[g.key] === o.v;
      return `<button type="button" data-f="${g.key}" data-v="${esc(o.v)}" aria-pressed="${on}" ${k === 0 && !on ? 'disabled' : ''} ${o.tip ? `data-tip="<b>${esc(o.l)}</b><small>${esc(o.tip)}</small>"` : ''}>${esc(o.l)}${k != null ? `<small class="num">${fmt(k)}</small>` : ''}</button>`;
    }).join('')}</div></div>`;
  }).join('');
  return `<div class="fl-pop" id="fl-pop" role="dialog" aria-label="Filters">${rows}</div>`;
}
function scores(anim) {
  const {m, lists, list} = filtered();
  const pins = lists.pinned; // pins are Lock scores, so Spin and VR have no Pinned tab
  const whose = S.viewer === 'owner' ? 'your' : 'this player’s';
  const groups = filterGroups(lists), used = groups.filter(g => S[g.key] && inUse(g.key));
  const sorts = [...SORTS, ...(nearReady() ? [NEAR_SORT] : [])], picked = sorts.find(([k]) => k === (S.sort || '')), cur = picked || SORTS[0], rev = Boolean(picked && S.sortRev);
  const nearSec = value => (value === 'near' ? `Against players near ${whose} rank` : '');
  const tabs = [...(pins.length ? [['pinned', 'Pinned', pins.length]] : []), ['top', 'Top', m.top.length], ['reign', 'Reigning', m.reign.length], ['recent', 'Recent', lists.recent.length]];
  return `<div class="sc-box"><div class="sec-head sc-head">
      <div><h2>Scores</h2>${S.section === 'scores' ? ''
        : `<p class="lede">The top 100 count toward RP, each 3% less than the one above. <a class="lede-link" href="/player/${esc(U.id)}/scores">All scores</a></p>`}</div>
      <div class="tabs seg" role="tablist" aria-label="Score lists" data-ink="lists">${tabs.map(([k, l, n]) => `<button role="tab" type="button" aria-selected="${S.list === k}" data-list="${k}">${l} <span class="num cap">${n}</span></button>`).join('')}</div>
    </div>
    <div class="tools">
      <div class="search-wrap"><label class="field">${ico('search')}<span class="sr">Search scores</span><input id="q" type="search" placeholder="Search map or mapper  ( / )" value="${esc(S.q)}" autocomplete="off" role="combobox" aria-controls="suggest" aria-autocomplete="list"></label>
        <div class="suggest" id="suggest" role="listbox" hidden></div></div>${S.list === 'recent' && S.mode === 'normal' ? `
      <div class="field day-f"><input id="sc-day" type="date" aria-label="Day" min="${FIRST_DAY}" max="${localDay(new Date())}" value="${esc(S.day)}"><button type="button" class="day-x" id="sc-day-x" aria-label="Clear day" ${S.day ? '' : 'hidden'}>${ico('x')}</button></div>` : ''}
      <div class="fl ${filtersOpen ? 'open' : ''}"><button type="button" class="field fl-btn ${used.length ? 'on' : ''}" id="filters" aria-expanded="${filtersOpen}" aria-controls="fl-pop">Filters${used.length ? `<span class="fl-n num">${used.length}</span>` : ''}</button>${filtersOpen ? filtersPanel(lists, groups) : ''}</div>
      ${MN.html({id: 'sort', label: 'Order', cls: 'sort', again: true, value: cur[0], options: sorts.map(([value, label, w]) => (value === cur[0]
        ? {value, label: w[rev ? 1 : 0], hint: `Again for ${w[rev ? 0 : 1].toLowerCase()}`, sec: nearSec(value)}
        : {value, label, sec: nearSec(value)}))})}
      <div class="pills" aria-label="Layout"><button type="button" aria-pressed="${S.view === 'list'}" data-view="list" aria-label="List">${ico('list')}</button><button type="button" aria-pressed="${S.view === 'grid'}" data-view="grid" aria-label="Grid">${ico('grid')}</button><button type="button" aria-pressed="${S.view === 'compact'}" data-view="compact" aria-label="Compact">${ico('rows')}</button></div>
    </div>
    ${used.length ? `<div class="fbar" role="group" aria-label="Filters in use">${used.map(g => `<button type="button" class="fchip" data-f="${g.key}" data-v="${esc(S[g.key])}" aria-label="Remove filter: ${esc(chipLabel(g, S[g.key]))}">${esc(chipLabel(g, S[g.key]))}${ico('x')}</button>`).join('')}<span class="cap num">${plural(list.length, 'play')}</span><button class="link" type="button" data-clear-filters>Clear filters</button></div>` : ''}
    <div id="score-body">${scoreBody(anim)}</div></div>`;
}
// The panel opens and closes in place; a choice in it or the × on a chip draws the list part again (choosing what
// is in use clears it), keeping the focus where it was, shown only after a key. A click elsewhere or Escape closes it.
function toggleFilters(open) {
  const fl = $('.fl');
  filtersOpen = open;
  if (!fl) return;
  fl.classList.toggle('open', open);
  fl.querySelector('#filters').setAttribute('aria-expanded', String(open));
  fl.querySelector('.fl-pop')?.remove();
  if (open) { const {lists} = filtered(); fl.insertAdjacentHTML('beforeend', filtersPanel(lists, filterGroups(lists))); }
}
R.addEventListener('click', e => {
  const t = e.target.closest?.('#filters,[data-f]');
  if (!t) { if (filtersOpen && !e.target.closest?.('.fl')) toggleFilters(false); return; }
  if (t.id === 'filters') return toggleFilters(!filtersOpen);
  const k = t.dataset.f, v = t.dataset.v, chip = t.classList.contains('fchip');
  S[k] = S[k] === v ? '' : v; S.page = 1;
  c.redrawScores();
  (chip ? $('#filters') : [...R.querySelectorAll(`.fl-pop [data-f="${k}"]`)].find(b => b.dataset.v === v))?.focus({focusVisible: e.detail === 0});
}, {signal: ac.signal});
R.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || !filtersOpen || !e.target.closest?.('.fl')) return;
  toggleFilters(false); $('#filters')?.focus();
}, {signal: ac.signal});

/* ── Scores page: how the top plays add up to rhythm points ── */
function rpChart() {
  const m = MODES[S.mode], top = m.top, n = top.length;
  if (n < 2) return `<div class="panel empty"><b>No ${m.label} top plays yet</b></div>`;
  const W = 1000, Hh = 230, T = 12, B = 12, peak = Math.max(...top.map(s => s.raw)) || 1, hi = peak * 1.06;
  const x = i => i * W / (n - 1), y = v => Hh - B - v / hi * (Hh - T - B);
  const path = k => top.map((s, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(s[k]).toFixed(1)}`).join('');
  const ticks = [0, Math.round(peak / 2), Math.round(peak)];
  const sumW = top.reduce((a, s) => a + s.weighted, 0) || 1, top10 = top.slice(0, 10).reduce((a, s) => a + s.weighted, 0), fcs = top.filter(s => s.fc).length, low = Math.min(...top.map(s => s.raw));
  const best = top[0], cw = W / n, id = 'rp' + Math.random().toString(36).slice(2, 7);
  const facts = [['Top 10 share', `${fmt(top10 / sumW * 100, 1)}%`, 'of weighted RP'], ['Best play', `${fmt(best.raw)} RP`, esc(best.beatmapTitle)],
    ['Lowest counted play', `${fmt(low)} RP`, 'anything above it raises the total'], ['Full combos', fmt(fcs), `of the top ${n}`]];
  // The chart with its four figures as a ruled list beside it.
  return `<div class="sec-head"><div><h2>Top ${n}</h2><p class="lede">Each play counts 3% less than the one above it.</p></div></div>
    <div class="chart-panel panel rp-box"><div class="rp-chart">
      <div class="panel-head"><h3>Awarded and weighted RP <span>· by position</span></h3><div class="rp-key"><span>Awarded</span><span class="w">Weighted</span></div></div>
      <div class="chart-wrap">${ticks.map(t => `<span class="yl num" style="top:${(y(t) / Hh * 100).toFixed(2)}%">${fmt(t)}</span>`).join('')}
        <svg class="chart draw rpc" viewBox="0 0 ${W} ${Hh}" preserveAspectRatio="none" role="img" aria-label="Awarded and weighted RP of the top ${n}">
          <defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" style="stop-color:var(--accent);stop-opacity:.22"/><stop offset="1" style="stop-color:var(--accent);stop-opacity:0"/></linearGradient></defs>
          ${ticks.map(t => `<line class="gl" x1="0" x2="${W}" y1="${y(t)}" y2="${y(t)}"/>`).join('')}
          <path d="${path('raw')}L${W},${Hh}L0,${Hh}Z" fill="url(#${id})"/><path class="ln" d="${path('raw')}"/><path class="ln w" d="${path('weighted')}"/>
          ${top.map((s, i) => `<rect class="hit" x="${Math.max(0, x(i) - cw / 2).toFixed(1)}" y="0" width="${cw.toFixed(1)}" height="${Hh}" data-tip="<b>#${s.pos} · ${esc(esc(s.beatmapTitle))}</b><small>${fmt(s.raw)} RP awarded · ${fmt(s.weighted)} weighted (${s.weight}%)</small>"/>`).join('')}
        </svg></div>
      <div class="xl num"><span>#1</span><span>#${n}</span></div>
    </div><div class="rp-facts">${facts.map(([l, v, s]) => `<div><small>${l}</small><b class="num">${v}</b><span>${s}</span></div>`).join('')}</div></div>`;
}

/* ── Scores page: against players ranked near this one ── */
const KIND_LABEL = Object.fromEntries(KINDS);
const NEAR_TOP = RhythiaX.ExodusKit.NEAR_TOP;
const mmss = secs => RhythiaX.ExodusKit.mmss(secs * 1000);
// better: 1 when more is better, -1 when less is, 0 when neither. src: 'g' the group numbers, 'p' plays a week,
// 'w' the other weeks' figures (server migration 052; a row stays out while the server does not send it).
// The best play and full combos are in the Top 100 block right above, so they are not repeated here.
const signed = (v, d) => `${v > 0 ? '+' : ''}${fmt(v, d)}`;
const METRICS = [
  ['acc', 'Accuracy', v => `${fmt(v, 2)}%`, 1, 'g'],
  ['misses', 'Misses per play', v => fmt(v, 1), -1, 'g'],
  ['rp', 'Average play', v => `${fmt(v)} RP`, 1, 'g'],
  ['pw', 'Plays a week', v => fmt(v, 1), 0, 'p'],
  ['climb', 'Places climbed a week', v => signed(v, 1), 1, 'w'],
  ['rp', 'RP gained a week', v => `${signed(v, 1)} RP`, 1, 'w'],
  ['top10', 'New top 10 plays a week', v => fmt(v, 1), 0, 'w'],
  ['stars', 'Map difficulty', v => `★ ${fmt(v, 2)}`, 0, 'g'],
  ['sfast', 'Played faster than 1.00×', v => `${fmt(v * 100, 0)}%`, 0, 'g'],
  ['secs', 'Average map length', mmss, 0, 'g'],
];
const finite = v => v != null && Number.isFinite(Number(v));
function metricOf(d, [k, label, show, better, src]) {
  const g = src === 'w' ? d.perWeek || {} : d.players?.groups || {}, pw = d.playsPerWeek || {};
  const [b, y, a] = ['below', 'you', 'above'].map(w => (src === 'p' ? pw[w] : g[w]?.[k])).map(v => (finite(v) ? Number(v) : null));
  if (y == null || b == null || a == null) return null;
  // One scale: better or worse than both groups where more (or less) is better; for the rest only most or least of
  // the three, never a judgement. Where between them is the line's job.
  let state = 'mid';
  if (better) { const ahead = v => (better > 0 ? y > v : y < v), behind = v => (better > 0 ? y < v : y > v); state = ahead(b) && ahead(a) ? 'hi' : behind(b) && behind(a) ? 'lo' : 'mid'; }
  else state = y > b && y > a ? 'more' : y < b && y < a ? 'less' : 'mid';
  return {label, show, b, y, a, state};
}
// One stat as a row of the table: its name, the player's value and the two groups', the three on one line from the
// lowest to the highest, each its own mark (▲ the players ranked above, over the line; the player's avatar on it;
// ▼ the players below, under it), and the verdict in words.
const VERDICT = {hi: ['up', 'Better than both'], lo: ['down', 'Worse than both'], more: ['flat', 'Most of the three'], less: ['flat', 'Least of the three'], mid: ['flat', 'Between them']};
function metricRow(m, who) {
  const lo = Math.min(m.b, m.y, m.a), hi = Math.max(m.b, m.y, m.a);
  const x = v => (hi > lo ? 6 + (v - lo) / (hi - lo) * 88 : 50).toFixed(1);
  const [t, l] = VERDICT[m.state];
  const mark = (k, name, v, bg = '') => `<i class="nm-m ${k}" style="left:${x(v)}%${bg}" data-tip="<b>${name}</b><small>${esc(m.show(v))}</small>"></i>`;
  return `<div class="nr-row"><span class="nr-l">${m.label}</span><b class="num">${m.show(m.y)}</b><span class="num a">${m.show(m.a)}</span><span class="num b">${m.show(m.b)}</span>
    <div class="nm-axis">${mark('a', 'Players above', m.a)}${mark('b', 'Players below', m.b)}${mark('y', who, m.y, `;background-image:${cssUrl(U.avatar_url)}`)}</div><span class="nr-v ${t}">${l}</span></div>`;
}
// Each type's share of this top against the players near the rank (both groups, each as many as it has players),
// as how many times as often; one sentence with the biggest difference each way, at 1.3× or more.
function typeRatios(t, kinds, b) {
  const na = b.above.players || 0, nb = b.below.players || 0, n = na + nb;
  if (!t.you || !n || !t.above || !t.below) return [];
  return kinds.map(k => { const g = ((t.above[k] || 0) * na + (t.below[k] || 0) * nb) / n, y = t.you[k] || 0; return {k, y, g, r: g > 0 ? y / g : null}; }).filter(x => x.r != null);
}
function typeSay(t, kinds, b, own) {
  const rs = typeRatios(t, kinds, b), more = rs.filter(x => x.r >= 1.3 && x.y >= .05).sort((x, y) => y.r - x.r)[0], less = rs.filter(x => x.r <= 1 / 1.3 && x.g >= .05).sort((x, y) => x.r - y.r)[0];
  if (!more && !less) return `<p class="nt-say">${own ? 'Your' : 'This'} top has about the same types as the players near ${own ? 'your' : 'this'} rank.</p>`;
  const part = x => `<b>${KIND_LABEL[x.k]} ${fmt(x.r, 1)}×</b>`;
  return `<p class="nt-say">${own ? 'You play' : 'This top has'} ${[more, less].filter(Boolean).map((x, i) => (i ? part(x) : `${part(x)} as often as the players near ${own ? 'your' : 'this'} rank`)).join(', ')}.</p>`;
}
function nearSection() {
  if (!nearOn()) return '';
  const own = S.viewer === 'owner', who = own ? 'You' : esc(U.username), whose = own ? 'your' : `${esc(U.username)}’s`;
  const head = `<div class="sec-head"><div><h2>Near ${whose} rank</h2><p class="lede">${who} against the players ranked just above and below, in ${MODES[S.mode].label}.</p></div></div>`;
  // No rank because Rhythia took it away (inactive or excluded): one line that says so, and nothing is asked.
  const out = !MODES[S.mode].rank && (ACCOUNT.ban === 'excluded' ? 'excluded' : ACCOUNT.inactive ? 'inactive' : '');
  if (out) return `<p class="near-only"><b>Near ${whose} rank</b> · ${out === 'excluded' ? `${own ? 'Your account is' : 'This account is'} excluded, so it has no rank.`
    : `No rank while ${own ? 'you are' : `${esc(U.username)} is`} inactive: no score in the last 30 days.`}</p>`;
  // Nothing while reading or when the server could not be reached; one line, with more on hover, when there is
  // nobody to compare with yet or online history is off.
  if (CMP.key !== cmpKey()) { loadNear(); return ''; }
  const d = CMP.data;
  if (!d) {
    const name = esc(U.username), line = (text, tip) => `<p class="near-only"><b>Near ${whose} rank</b> · ${text}${tip ? ` <span class="near-i" data-tip="${tip}">${ico('info')}</span>` : ''}</p>`;
    if (CMP.reason === 'off') return `<div class="near-off"><b>Near ${whose} rank</b>${onlineOffer(`${who} against the players ranked just above and below. It needs online history.`)}</div>`;
    if (CMP.reason === 'not_ranked' || CMP.reason === 'unknown') return line(`Shows once ${own ? 'you reach' : `${name} reaches`} the top ${fmt(NEAR_TOP)} in Lock.`,
      `<b>Players near a rank</b><small>They are compared by their top 100, which is kept for the top ${fmt(NEAR_TOP)}.</small>`);
    if (CMP.reason === 'no_scores') return line(`${own ? 'Your' : `${name}’s`} top 100 is read once a day. Check back tomorrow.`,
      `<b>Read once a day</b><small>New players in the top ${fmt(NEAR_TOP)} are added after the next daily read.</small>`);
    return '';
  }
  const b = d.band, m = d.summary, ms = METRICS.map(x => metricOf(d, x)).filter(Boolean);
  const verdict = {ahead: 'Ahead of them', at_level: 'At their level', slightly_behind: 'A little behind', behind: 'Behind them'}[m.verdict];
  const key = `<div class="nt-key"><span class="a">Above</span><span class="y"><i class="nm-av" style="background-image:${cssUrl(U.avatar_url)}"></i>${who}</span><span class="b">Below</span></div>`;
  const sets = [['below', m.below, `most players below score higher than ${own ? 'you' : 'this player'}`], ['at', m.at, 'between the two groups'], ['above', m.above, `${own ? 'you score' : 'this player scores'} higher than most players above`]];
  const t = d.mapTypes || {}, kinds = Object.keys(KIND_LABEL).filter(k => t.you?.[k] || t.above?.[k] || t.below?.[k]);
  const share = (w, k) => { const v = t[w] || {}, sum = kinds.reduce((x, j) => x + (v[j] || 0), 0) || 1; return (v[k] || 0) / sum; };
  // The verdict and the two groups, and the shared maps split three ways, in one panel.
  const summary = `<div class="panel nr-sum"><p class="nr-line"><b>${verdict || 'Too few shared maps'}</b> · ${verdict
      ? `${own ? 'you score' : 'scores'} higher than ${fmt(m.share * 100, 0)}% of them on the ${fmt(m.compared)} of ${fmt(m.scores)} top maps both groups play too`
      : 'fewer than 10 of the top maps are played by both groups'}</p>
    <p class="nr-groups"><span>Players above <b class="num">#${fmt(b.above.from)}–${fmt(b.above.to)}</b> · ${fmt(b.above.players)}</span><span>Players below <b class="num">#${fmt(b.below.from)}–${fmt(b.below.to)}</b> · ${fmt(b.below.players)}</span></p>
    <div class="nr-split">${sets.map(([k, n, l]) => `<div class="${k}"><b class="num">${fmt(n)}</b><span>${l}</span></div>`).join('')}</div></div>`;
  const stats = ms.length ? `<div class="panel near-stats"><div class="panel-head"><h3>Top 100 <span>· ${who.toLowerCase() === 'you' ? 'yours' : `${esc(U.username)}’s`} against theirs</span></h3>${key}</div>
      <div class="nr-rows"><div class="nr-row nr-th"><span></span><span>${who}</span><span class="a">Above</span><span class="b">Below</span><span></span><span></span></div>${ms.map(x => metricRow(x, who)).join('')}</div></div>` : '';
  // Each type's share of each top, a thin line under it.
  const types = kinds.length ? `<div class="panel nt"><div class="panel-head"><h3>Map types <span>· share of each top 100</span></h3></div>${typeSay(t, kinds, b, own)}
      <div class="nt-tab" style="--n:${kinds.length}"><span></span>${kinds.map(k => `<span class="nt-h" style="--c:var(--k-${k})">${KIND_LABEL[k]}</span>`).join('')}
      ${[['above', 'Above'], ['you', who], ['below', 'Below']].map(([w, l]) => `<span class="ps-who ${w}">${l}</span>${kinds.map(k => { const x = share(w, k); return `<span class="nt-c" style="--c:var(--k-${k})"><b class="num">${fmt(x * 100, 0)}%</b><i style="width:${(x * 100).toFixed(1)}%"></i></span>`; }).join('')}`).join('')}</div></div>` : '';
  const band = b.above.players + b.below.players, short = x => esc(KIND_LABEL[x] || 'Map');
  const mapRow = (title, sub, n, tip) => `<div class="nx-row"><div class="nx-t"><b>${esc(title)}</b><small>${sub}</small></div>
      <div class="nx-n" ${tip ? `data-tip="${tip}"` : ''}><span class="nx-bar"><i style="width:${(n / (band || 1) * 100).toFixed(1)}%"></i></span><span class="num">${n >= 5 ? `<b>${fmt(n)}</b> of ${fmt(band)}` : 'fewer than 5'}</span></div></div>`;
  const theirs = (d.players?.missing || []).map(x => mapRow(x.title, `by ${esc(x.mapper || '—')} · ★ ${fmt(x.stars, 2)} · ${short(x.kind)}`, x.a + x.b, `<b>${fmt(x.b)} below, ${fmt(x.a)} above</b>`)).join('');
  const byId = new Map(MODES[S.mode].top.map(s => [String(s.id), s]));
  const yours = (d.scores || []).map(c => ({c, s: byId.get(String(c.scoreId)), n: c.all?.players || 0})).filter(x => x.s && x.n < band * .2)
    .sort((x, y) => x.n - y.n || x.s.pos - y.s.pos).slice(0, 6)
    .map(({c, s, n}) => mapRow(s.beatmapTitle, `#${s.pos} in ${whose} top · ${short(c.quantum ? 'quantum' : c.kind)}`, n)).join('');
  const lists = theirs || yours ? `<div class="nx-pair">
      ${theirs ? `<div class="panel nx"><div class="panel-head"><h3>Their maps, missing from ${own ? 'yours' : whose + ' top'}</h3><span class="cap">have it in their top 100${own && S.mode === 'normal' ? '<a class="btn nx-all" href="/maps?view=near">See all in Maps</a>' : ''}</span></div>${theirs}</div>` : ''}
      ${yours ? `<div class="panel nx"><div class="panel-head"><h3>${own ? 'Your' : whose} maps they rarely play</h3><span class="cap">have it in their top 100</span></div>${yours}</div>` : ''}</div>` : '';
  return head + summary + stats + types + lists;
}

/* ── Score menu ── */
function closeMenu() { R.querySelector('.menu')?.remove(); R.querySelectorAll('[data-menu][aria-expanded="true"]').forEach(b => b.setAttribute('aria-expanded', 'false')); }
function openMenu(btn, id) {
  const open = btn.getAttribute('aria-expanded') === 'true';
  closeMenu(); if (open) return;
  const s = [...SCORES_ALL(), ...dayList()].find(x => String(x.id) === String(id));
  const r = btn.getBoundingClientRect(), m = document.createElement('div');
  m.className = 'menu'; m.setAttribute('role', 'menu');
  m.innerHTML = `${s ? `<header><strong>${esc(s.beatmapTitle)}</strong><small class="num">${fmt(s.acc, 2)}% · ${s.speedKey}× · ${ago(s.created_at)}</small></header>` : ''}
    <a role="menuitem" href="/score/${encodeURIComponent(id)}">${ico('ext')}Open score page</a>
    ${S.viewer === 'owner' ? `<button role="menuitem" type="button" data-pin="${esc(id)}">${ico('pin')}${S.pins.includes(String(id)) ? 'Unpin from profile' : 'Pin to profile'}</button>` : ''}
    ${s?.replay_url ? `<a role="menuitem" href="${esc(s.replay_url)}" target="_blank" rel="noopener" download>${ico('dl')}Download replay</a>` : ''}`;
  m.style.top = `${r.bottom + scrollY + 6}px`; m.style.left = `${Math.max(12, r.right + scrollX - 250)}px`;
  $('.exo').appendChild(m); btn.setAttribute('aria-expanded', 'true');
  m.querySelector('a,button').focus({preventScroll: true});
}

return {scores, scoreBody, rpChart, nearSection, suggest, pickSuggestion, sug, closeMenu, openMenu};
};
