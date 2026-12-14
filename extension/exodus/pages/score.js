// =============================================
// Reimagined for Rhythia — Exodus score page
// =============================================
// /score/:id: the play, how it stands on its map, Rhythia's replay player (laid over a slot
// by the shell), on the player's own play every speed of the map (Insight's model) and how the map plays (from the
// history service).

var RhythiaX = RhythiaX || {};

(function () {
'use strict';
const K = () => RhythiaX.ExodusKit;
const {SITE, Data, esc, cssUrl, fmt, REDUCED, when, ago, fullDate, diff, status, grade, GRADE_C, MODES, mods, av, accTxt, shell, slot, playsHtml, playsNote, playsMissing, REPLAY_SPEEDS, speedLabel, ask, row, morph} = RhythiaX.ExodusKit;

/* ════════════════════ Score ════════════════════ */
function score(host, ctx) {
  const R = host.shadowRoot, ac = new AbortController(), sig = {signal: ac.signal}, $ = s => R.querySelector(s);
  const ui = shell(R, sig);
  const id = ctx.id;
  const S = {d: null, hist: undefined, allowed: false, plays: undefined, playsErr: '', enter: true, dock: null, live: false, speed: 0, again: null};

  function hero(d) {
    // The score as data.js keeps it carries no letter of Rhythia's own; a play marked as failed is F.
    const s = d.score, m = d.map, acc = s.acc ?? 0, g = grade(acc, s.misses, undefined, s.passed === false), [dl, dc] = diff(m?.difficulty ?? s.difficulty);
    const C = 2 * Math.PI * 52, off = C * (1 - Math.min(100, acc) / 100);
    return `<section class="v-hero ${S.enter ? 'enter' : ''}"><div class="v-banner" style="background-image:${cssUrl(m?.art || '')}"></div><div class="container v-hero-in">
      <div class="v-ring" style="--g:${GRADE_C[g]}" data-tip="<b>${accTxt(s.acc)} accuracy</b><small>Grade ${g}</small>">
        <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="bg"/><circle cx="60" cy="60" r="52" class="fg" style="stroke-dasharray:${C};stroke-dashoffset:${REDUCED || !S.enter ? off : C};--off:${off}"/></svg>
        <span><b>${esc(g)}</b><small class="num">${accTxt(s.acc)}</small></span></div>
      <div class="v-who">
        <span class="cap">Score</span>
        <h1>${m ? `<a href="/maps/${esc(m.id)}">${esc(s.title || m.title)}</a>` : esc(s.title)}</h1>
        <p class="v-by"><a class="v-player" href="/player/${esc(s.userId)}">${av(d.top.find(x => x.userId === s.userId)?.avatar || d.best?.avatar || '')}${esc(s.username)}</a>
          <span data-tip="<b>${esc(fullDate(s.at))}</b>">${esc(ago(s.at))}</span>${m ? `<span>mapped by <a href="/player/${esc(m.mapperId)}">${esc(m.mapper)}</a></span>` : ''}</p>
        <div class="v-chips"><span class="v-chip" style="--c:${dc}">${dl}</span>${m ? `<span class="v-chip" style="--c:${status(m)[1]}">${status(m)[0]}</span><span class="v-chip plain num">★ ${fmt(m.stars, 2)}</span>` : ''}
          <span class="v-chip plain"><img src="${SITE}/${MODES[d.mode][1]}" alt="">${MODES[d.mode][0]}</span>${s.passed === false ? '<span class="v-chip" style="--c:var(--bad)">Failed</span>' : ''}${mods(s)}</div>
        ${/^https:\/\//.test(s.replay || '') ?`<div class="v-act"><a class="btn" href="${esc(s.replay)}" target="_blank" rel="noopener" download><svg class="ico" aria-hidden="true"><use href="#i-dl"/></svg>Download replay</a></div>` : ''}
      </div></div>
      <div class="container"><div class="v-kpis" id="v-stand">${strip(d)}</div></div></section>`;
  }

  // One strip: the play's RP and misses, where it stands on its map, and the player's day around it.
  function strip(d) {
    const s = d.score, best = d.best, top = d.top[0], cell = (label, value, sub = '', tip = '') => `<div ${tip ? `data-tip="${tip}"` : ''}><small>${label}</small><b class="num">${value}</b>${sub ? `<span class="ks">${sub}</span>` : ''}</div>`;
    const hit = Math.max(0, (s.notes || 0) - (s.misses || 0)), cells = [
      cell('Rhythm points', fmt(s.rp)),
      cell('Misses', `<span class="${s.misses ? 'bad' : ''}">${fmt(s.misses)}</span>`, `${fmt(hit)} / ${fmt(s.notes)} hit`),
      best && best.id === s.id ? cell('Place on this map', `#${fmt(best.place)}`, `of ${fmt(best.total)} players`, `<b>${esc(s.username)}’s best on this map</b><small>${d.mode === 'spin' ? 'Spin' : 'Lock'}</small>`)
        : best ? cell('Place on this map', 'Not their best', `<a href="/score/${esc(best.id)}">Best: #${fmt(best.place)} of ${fmt(best.total)}</a>`, `<b>Their best here</b><small>${accTxt(best.acc)} · ${fmt(best.rp)} RP · ${esc(ago(best.at))}</small>`)
        : cell('Place on this map', '—', '', `<b>${d.map ? 'Rhythia lists no best score for this player here' : 'Rhythia did not say which map this is'}</b>`),
    ];
    // First place already says it all; otherwise the gap to it, and who holds it.
    if (top && top.id !== s.id) {
      const dRp = (s.rp || 0) - (top.rp || 0), dAcc = (s.acc || 0) - (top.acc || 0);
      cells.push(cell('Against first place', `${dRp < 0 ? '−' : '+'}${fmt(Math.abs(dRp))} RP`, `<a href="/score/${esc(top.id)}">${esc(top.username)}</a> · ${dAcc < 0 ? '−' : '+'}${fmt(Math.abs(dAcc), 2)}%`, `<b>${esc(top.username)}: ${fmt(top.rp)} RP · ${accTxt(top.acc)}</b><small>${fmt(s.misses)} vs ${fmt(top.misses)} misses</small>`));
    }
    cells.push(dayCell(d, cell));
    return cells.join('');
  }
  // From the community history (Reimagined's VPS), with the same consent as everywhere else.
  function dayCell(d, cell) {
    const none = tip => cell('That day', '—', '', `<b>${tip}</b>`);
    if (!S.allowed) return none('Turn on community history in the Reimagined popup to see RP and rank around this day');
    if (S.hist === undefined) return cell('That day', '<i class="skeleton" style="display:block;width:90px;height:24px;margin-top:4px"></i>');
    if (S.hist === null) return none('The community history did not answer');
    const day = when(d.score.at).toISOString().slice(0, 10), list = S.hist.filter(x => x.skillPoints > 0);
    if (!list.length) return none('No history for this player yet');
    if (day < list[0].date) return none(`This play is older than the ${list.length} days of history`);
    const before = [...list].reverse().find(x => x.date < day), after = list.find(x => x.date > day) || list.find(x => x.date === day);
    if (!before || !after) return none('Not enough history around this day yet');
    const dRp = after.skillPoints - before.skillPoints, dRank = (before.globalRank || 0) - (after.globalRank || 0);
    return cell('That day', `<span class="${dRp > .05 ? 'good' : ''}">${dRp >= 0 ? '+' : '−'}${fmt(Math.abs(dRp), 1)} RP</span>`, `#${fmt(before.globalRank)} → #${fmt(after.globalRank)}${dRank ? ` (${dRank > 0 ? '▲' : '▼'} ${fmt(Math.abs(dRank))})` : ''}`,
      `<b>${esc(before.date)} to ${esc(after.date)}</b><small>Counting every play that day</small>`);
  }
  // Watching a replay slower: its own speed change, from the speed the play was set at (a 1.45× play at 0.5× runs
  // at 0.725×). Shown once the replay's controls answer.
  const recorded = () => S.d?.score.speed || 1;
  function speedBar() {
    if (!S.live) return '<div class="v-pbar" id="v-pbar" hidden></div>';
    const rec = recorded();
    return `<div class="v-pbar" id="v-pbar"><span class="cap">Replay speed</span><div class="pills" aria-label="Replay speed">${REPLAY_SPEEDS.map(f => `<button type="button" data-rspeed="${f}" aria-pressed="${Math.abs(S.speed - rec * f) < .005}">${speedLabel(f)}×</button>`).join('')}</div>
      <span class="cap num">Played at ${speedLabel(Number(rec.toFixed(2)))}×</span></div>`;
  }
  function playsSec(d) {
    // S.plays: undefined while asked, null without online history, else the history service's answer.
    const p = S.plays;
    const body = S.playsErr ? `<p class="cap">${esc(S.playsErr)}</p>` : p === undefined ? '<div class="skeleton" style="height:120px;border-radius:5px"></div>'
      : p?.state === 'done' ? playsHtml(p, d.score.speed || 1) : playsMissing(p);
    return `<section class="container v-sec" id="v-plays-sec"><div class="sec-head"><div><h2>What the map asks</h2><p class="lede">${playsNote}${d.score.speed !== 1 ? ` Speeds are shown at this play’s ${fmt(d.score.speed, 2)}×.` : ''}</p></div>${d.map ? `<a class="v-more" href="/maps/${esc(d.map.id)}">Map page →</a>` : ''}</div>${body}</section>`;
  }
  // Every speed: on the player's own Lock score, Insight's model of each speed of the map (ExodusData.insight), for
  // the maps its Play again picks. Folded until opened.
  function hard(p) {
    return p >= 40 ? ['up', 'Within reach'] : p >= 20 ? ['mid', 'Hard'] : p >= 10 ? ['', 'Needs a good day'] : ['even', 'Out of reach'];
  }
  function againSec() {
    const m = S.again;
    if (!m) return '<div id="v-again" hidden></div>';
    const rows = m.speeds.map(r => {
      const mine = r.speed === m.best.speed, [cls, text] = hard(r.chance), out = !mine && (r.beyond || r.chance < 10);
      const label = mine ? 'Your best' : r.beyond ? 'Nobody passes with that many misses' : text;
      return `<div class="v-row ${mine ? 'me' : out ? 'out' : ''}"><b class="num">${fmt(r.speed, 2)}×</b><span class="v-hw ${mine ? '' : r.beyond ? 'even' : cls}">${label}</span>
        <span class="v-chance num"><i><i style="width:${Number(r.chance)}%"></i></i><span>${fmt(r.chance)}%</span></span><span class="num mi">${fmt(r.misses[0])}-${fmt(r.misses[2])}</span>
        <span class="num">${fmt(r.rp)}</span><span class="num ${r.gain > 0 && !out ? 'gain' : 'dim'}">${r.gain > 0 ? `+${fmt(r.gain)}` : '—'}</span></div>`;
    }).join('');
    return `<section class="container v-sec" id="v-again"><details class="v-spd"><summary><h2>Every speed</h2><span class="cap">Your best here: ${fmt(m.best.rp)} RP at ${fmt(m.best.speed, 2)}×, ${fmt(m.best.misses)} misses</span></summary>
      <div class="panel v-table"><div class="v-cols"><span>Speed</span><span>How hard</span><span>Pass a try</span><span class="mi">Misses</span><span>RP</span><span>Total</span></div>${rows}</div></details></section>`;
  }
  function topSec(d) {
    if (!d.top.length) return '';
    const s = d.score, rows = d.top.slice(0, 5);
    const mine = !rows.some(x => x.id === s.id) && d.best?.id === s.id ? d.best : null;
    return `<section class="container v-sec"><div class="sec-head"><div><h2>Top of this map</h2><p class="lede">${d.mode === 'spin' ? 'Spin' : 'Lock'} scores, one per player.</p></div><a class="v-more" href="/maps/${esc(d.map.id)}">Full leaderboard →</a></div>
      <div class="panel v-table">${rows.map((x, i) => row(x, i + 1, x.id === s.id)).join('')}${mine ? `<div class="v-gap">…</div>${row(mine, mine.place, true)}` : ''}</div></section>`;
  }
  function render() {
    const d = S.d;
    if (!d) return;
    morph($('#hero'), hero(d));
    morph($('#body'), `<div class="v-page ${S.enter ? 'enter' : ''}">
      <section class="container v-sec"><div class="sec-head"><div><h2>Replay</h2></div></div>${slot()}${speedBar()}</section>
      ${againSec()}${playsSec(d)}${topSec(d)}<div style="height:96px"></div></div>`);
    S.dock?.release();
    S.dock = ctx.dock($('#v-dock'));
    if (S.enter && !REDUCED) requestAnimationFrame(() => requestAnimationFrame(() => { const fg = R.querySelector('.v-ring .fg'); if (fg) fg.style.strokeDashoffset = fg.style.getPropertyValue('--off'); }));
  }
  function redraw(sel, html) { morph.outer($(sel), html); S.dock?.refresh(); }
  // Follow the replay: show the speed row once its controls answer, and keep it in step.
  let poll = 0;
  async function watchReplay() {
    const r = await ask('state');
    if (ac.signal.aborted) return;
    const live = Boolean(r.ok) && Boolean(S.d), speed = r.speed || 0;
    if (live !== S.live || Math.abs(speed - S.speed) > .001) { S.live = live; S.speed = speed; const b = $('#v-pbar'); if (b) { morph.outer(b, speedBar()); S.dock?.refresh(); } }
    poll = setTimeout(watchReplay, live ? 1500 : 1000);
  }
  const watchNow = () => { clearTimeout(poll); watchReplay(); };

  async function load() {
    const snap = await Data().pageSnapshot(`score:${id}`).catch(() => null);
    if (ac.signal.aborted) return;
    if (snap) { S.d = snap; render(); }
    else $('#body').innerHTML = '<div class="container v-sk"><div class="skeleton" style="height:200px;border-radius:6px"></div><div class="skeleton" style="height:140px;border-radius:6px;margin-top:24px"></div></div>';
    let d = null;
    try { d = await Data().scorePage(id, ac.signal); } catch (err) {
      if (ac.signal.aborted) return;
      if (!S.d) { $('#body').innerHTML = `<div class="container"><div class="empty" style="padding:120px 0"><b>Could not load this score</b>${esc(err.message)}<div style="margin-top:16px"><button class="btn" type="button" data-native-x>Show Rhythia's page</button></div></div></div>`; return; }
      // The saved score stays, and the day around the play and how its map plays are still asked for.
      ui.toast('Showing the saved score; Rhythia did not answer.');
    }
    if (ac.signal.aborted) return;
    if (d) {
      const was = S.d;
      S.d = d;
      if (was) S.enter = false;
      render();
    } else d = S.d;
    S.enter = false;
    // The day around the play, from the community history, and how the map plays: neither waits for the other.
    const plays = loadPlays(d);
    loadAgain(d);
    S.allowed = await Data().historyAllowed().catch(() => false);
    if (S.allowed) { S.hist = await Data().historyOf(d.score.userId, ac.signal).catch(() => null); }
    if (!ac.signal.aborted) morph($('#v-stand'), strip(d));
    await plays;
  }
  // What the map asks, from the history service: by the map's hash and number, as the map page asks (the service
  // queues a map it has not read only by its hash), or by the score's song id when Rhythia did not say which map.
  async function loadPlays(d) {
    S.playsErr = '';
    try { S.plays = await Data().mapPlays(d.map?.hash || d.score.hash, d.map?.id, ac.signal, d.map?.file); } catch (err) { if (ac.signal.aborted) return; S.playsErr = err.message || 'The history service did not answer.'; }
    if (!ac.signal.aborted) redraw('#v-plays-sec', playsSec(d));
  }
  async function loadAgain(d) {
    if (d.mode !== 'normal' || !d.map || RhythiaX.ExodusPrefs?.modules?.nearRank === false) return;
    const me = await Data().signedIn(ac.signal);
    if (ac.signal.aborted || !me || String(me.id) !== String(d.score.userId)) return;
    const a = await Data().insight(me.id, ac.signal).catch(() => null);
    if (ac.signal.aborted) return;
    S.again = a?.again?.find(m => String(m.id) === String(d.map.id)) || null;
    if (S.again) redraw('#v-again', againSec());
  }
  R.addEventListener('click', e => {
    if (e.target.closest('[data-native-x]')) return ctx.showNative();
    const on = e.target.closest('[data-online]');
    if (on && S.d) { RhythiaX.ExodusKit.turnOnline(on, e, ui.toast, () => { S.plays = undefined; redraw('#v-plays-sec', playsSec(S.d)); loadPlays(S.d); }, ac.signal); return; }
    const sp = e.target.closest('[data-rspeed]');
    if (sp) ask('speed', recorded() * Number(sp.dataset.rspeed)).then(() => setTimeout(watchNow, 120));
  }, sig);
  load();
  watchReplay();

  return {
    state: () => ({}), idle: () => true, relayout() {}, page() {},
    destroy() { ac.abort(); clearTimeout(poll); ui.hide(); S.dock?.release(); },
  };
}

K().page('score', score);
})();
