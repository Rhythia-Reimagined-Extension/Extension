// =============================================
// Reimagined for Rhythia — Exodus titles
// =============================================
// /titles: Rhythia's six titles, what each one needs, and where the signed-in player stands on the way. The rule is
// the one both looks share (shared/game-terms.js); what #30 has comes from the first leaderboard page, asked only
// for a player past 10,000 RP.

var RhythiaX = RhythiaX || {};

(function () {
'use strict';
const K = () => RhythiaX.ExodusKit;
const {SITE, Data, esc, fmt, TITLES} = RhythiaX.ExodusKit;
const {NEXT, rpToGo, standing, percent} = RhythiaX.GameTerms;

// What each title needs, in Rhythia's words.
const NEEDS = [`Below ${fmt(NEXT[0])} RP`, `${fmt(NEXT[0])}–${fmt(NEXT[1] - 1)} RP`, `${fmt(NEXT[1])}–${fmt(NEXT[2] - 1)} RP`, `${fmt(NEXT[2])}–${fmt(NEXT[3])} RP`,
  `Above ${fmt(NEXT[3])} RP`, 'Top 30 (Global)'];
// Grandmaster's colour is a grey; as text it is the text colour.
const ink = t => (t.id === 'grandmaster' ? 'var(--text)' : t.c);
const ceil = v => fmt(Math.max(0, Math.ceil(v)));
const art = (t, cls) => `<img class="${cls}" src="${SITE}/titles/${t.id}.png" alt="">`;

function titles(host, ctx) {
  const R = host.shadowRoot, ac = new AbortController(), sig = {signal: ac.signal}, $ = s => R.querySelector(s);
  const ui = K().shell(R, sig);
  // me: undefined while the session is read, null signed out (or not read: failed); p30: what #30 has, for a
  // player past 10,000 RP.
  const S = {me: undefined, failed: false, p30: null};
  const rp = () => S.me?.skill_points || 0, rank = () => S.me?.position || 0;

  // The way to the next title: what it takes, in words and as a bar in the title's colour.
  function way(st) {
    const r = rank();
    if (st.i === 5) return {big: `#${fmt(r)} of the top 30`, sm: 'The highest Rhythia title', u: 1};
    if (st.i === 4) {
      if (!r) return {big: 'Not ranked', sm: 'Grandmaster needs a rank. The next ranked score brings it back.', u: 0};
      return {big: `${st.near ? 'Almost there · ' : ''}${fmt(r - 30)} place${r - 30 === 1 ? '' : 's'} to Grandmaster`,
        sm: S.p30 ? `#30 has ${fmt(S.p30, 0)} RP, ${ceil(S.p30 - rp())} RP more than you` : `#${fmt(r)} on the leaderboard`, u: st.u};
    }
    const n = TITLES[st.i + 1];
    return {big: `${st.near ? 'Almost there · ' : ''}${ceil(rpToGo(st.i, rp()))} RP to ${n.name}`, sm: `${percent(st.u)}% of the way · ${n.name} starts ${st.i === 3 ? 'above' : 'at'} ${fmt(NEXT[st.i])} RP`, u: st.u};
  }
  function mine() {
    if (S.me === undefined) return `<section class="t-me panel" aria-busy="true"><div class="skeleton" style="width:88px;height:88px;border-radius:6px"></div><div style="flex:1"><div class="skeleton" style="width:200px;height:26px"></div><div class="skeleton" style="width:min(360px,90%);height:14px;margin-top:14px"></div></div></section>`;
    if (S.failed) return '<section class="t-me panel"><div class="t-mid"><b>Your title did not load</b><p>Rhythia did not answer.</p></div><button class="btn" type="button" data-t-retry>Try again</button></section>';
    if (!S.me) return `<section class="t-me panel">${art(TITLES[0], 't-big')}<div class="t-mid"><span class="cap">Your current Rhythia title</span><b style="color:${TITLES[0].c}">${TITLES[0].name}</b><p>Sign in to see your progress.</p></div>
      <button class="btn primary" type="button" data-native-click="Sign in">Sign in</button></section>`;
    const st = standing(rp(), rank(), S.p30), t = TITLES[st.i], w = way(st);
    return `<section class="t-me panel" style="--c:${t.c}">${art(t, 't-big')}<div class="t-mid"><span class="cap">Your current Rhythia title</span><b style="color:${ink(t)}">${esc(t.name)}</b>
        <div class="t-bar" role="img" aria-label="${esc(w.big)}"><i style="width:${(w.u * 100).toFixed(1)}%"></i></div>
        <p><span>${esc(w.big)}</span><small>${esc(w.sm)}</small></p></div>
      <div class="t-rp"><b class="num">${fmt(rp(), 0)}</b><small>RP${rank() ? ` · #${fmt(rank())}` : ''}</small><a class="btn" href="/player/${esc(S.me.id)}">Your profile</a></div></section>`;
  }
  // Each title with what it needs; signed in, also whether it is reached, held now or how far it is.
  function ladder() {
    const st = S.me ? standing(rp(), rank(), S.p30) : null;
    const state = k => {
      if (!st) return '';
      if (k === st.i) return '<span class="t-st now">Your title</span>';
      if (k < st.i && !(st.i === 5 && k === 4)) return '<span class="t-st done">Reached</span>';
      if (st.i === 5 && k === 4) return '<span class="t-st done">Passed</span>';
      if (k === 5) return `<span class="t-st">${rank() ? `${fmt(rank() - 30)} place${rank() - 30 === 1 ? '' : 's'} to go` : 'Needs a rank'}</span>`;
      return `<span class="t-st">${ceil(rpToGo(k - 1, rp()))} RP to go</span>`;
    };
    return `<section class="t-all"><h2>All titles</h2><ol class="t-grid">${TITLES.map((t, k) => `<li class="t-card ${st && k === st.i ? 'on' : ''}" style="--c:${t.c}">
      ${art(t, 't-art')}<span class="t-txt"><b style="color:${ink(t)}">${esc(t.name)}</b><small>${esc(NEEDS[k])}</small></span>${state(k)}</li>`).join('')}</ol></section>`;
  }
  function render() {
    $('#hero').innerHTML = '';
    $('#body').innerHTML = `<div class="b-page enter">
      <section class="container b-head"><div class="b-title">${art(TITLES[5], 'b-mascot t-mascot')}<div><span class="cap">Titles</span><h1>Rhythia titles</h1><p>Titles indicate each user's skill and dedication to the game.</p></div></div></section>
      <div class="container t-page"><div id="t-me">${mine()}</div><div id="t-all">${ladder()}</div></div><div style="height:96px"></div></div>`;
  }
  const fill = () => { const a = $('#t-me'), b = $('#t-all'); if (a) a.innerHTML = mine(); if (b) b.innerHTML = ladder(); };

  render();
  // signedIn() answers undefined when Rhythia did not answer: that is no reason to ask for a sign-in.
  const readMe = () => Data().signedIn(ac.signal).then(async me => {
    if (ac.signal.aborted) return;
    S.failed = me === undefined;
    S.me = me || null;
    fill();
    // Past 10,000 RP the way to Grandmaster is what #30 has.
    if (rp() > NEXT[3] && !(rank() > 0 && rank() <= 30)) {
      const list = await Data().topPlaces('normal', ac.signal).catch(() => null);
      S.p30 = list?.find(p => p.position === 30)?.rp ?? null;
      if (S.p30 && !ac.signal.aborted) fill();
    }
  }).catch(() => { if (!ac.signal.aborted) { S.failed = true; S.me = null; fill(); } });
  readMe();
  R.addEventListener('click', e => { if (e.target.closest('[data-t-retry]')) { S.me = undefined; S.failed = false; fill(); readMe(); } }, sig);

  return {
    state: () => ({}), idle: () => true, relayout() {}, page() {},
    destroy() { ac.abort(); ui.hide(); },
  };
}

const css = `
.t-mascot{width:84px;height:84px}
.t-page{display:flex;flex-direction:column;gap:32px;margin-top:28px}
.t-me{display:flex;align-items:center;gap:24px;padding:22px 26px;border-radius:6px;box-shadow:inset 0 0 0 1px var(--line),inset 4px 0 0 var(--c,var(--line-2))}
.t-big{width:88px;height:88px;flex:none;object-fit:contain}
.t-mid{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.t-mid > b{font-size:26px;font-weight:800;letter-spacing:-.02em}
.t-mid p{margin:6px 0 0;display:flex;flex-direction:column;gap:2px;color:var(--text-2)}
.t-mid p span{font-weight:650;color:var(--text)}
.t-mid p small{font-size:13px;color:var(--muted)}
.t-bar{position:relative;height:12px;margin-top:10px;max-width:520px;border-radius:4px;overflow:hidden;background:var(--panel-3);box-shadow:inset 0 0 0 1px var(--line)}
.t-bar i{position:absolute;inset:0 auto 0 0;border-radius:inherit;background:repeating-linear-gradient(135deg,color-mix(in srgb,var(--c) 85%,transparent) 0 10px,color-mix(in srgb,var(--c) 55%,transparent) 10px 20px);animation:tFill 1s var(--ease) both}
@keyframes tFill{from{width:0}}
.t-rp{display:flex;flex-direction:column;align-items:flex-end;gap:2px;flex:none}
.t-rp b{font-size:24px;font-weight:800}
.t-rp small{font-size:12.5px;color:var(--muted);font-weight:600}
.t-rp .btn{margin-top:10px}
.t-all h2{margin:0 0 14px;font-size:20px;font-weight:800}
.t-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:0;padding:0;list-style:none}
.t-card{display:flex;align-items:center;gap:14px;padding:14px 16px;border-radius:5px;background:var(--panel);box-shadow:inset 0 0 0 1px var(--line);transition:transform .2s var(--ease),box-shadow .2s}
.t-card:hover{transform:translateY(-2px);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--c) 45%,transparent)}
.t-card.on{background:color-mix(in srgb,var(--c) 10%,var(--panel));box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--c) 55%,transparent)}
.t-art{width:52px;height:52px;flex:none;object-fit:contain}
.t-txt{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1}
.t-txt b{font-weight:750;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.t-txt small{font-size:13px;color:var(--muted)}
.t-st{flex:none;padding:2px 8px;border-radius:4px;font-size:11.5px;font-weight:700;color:var(--muted);box-shadow:inset 0 0 0 1px var(--line-2);white-space:nowrap}
.t-st.now{color:var(--c);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--c) 55%,transparent)}
.t-st.done{color:var(--text-2)}
@media (max-width:1000px){.t-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:700px){.t-me{flex-wrap:wrap}.t-rp{align-items:flex-start;flex-direction:row;flex-wrap:wrap;gap:8px 12px;width:100%}.t-rp .btn{margin:0 0 0 auto}.t-grid{grid-template-columns:1fr}}
@media (prefers-reduced-motion:reduce){.t-bar i{animation:none}.t-card{transition:none}}
`;

K().page('titles', titles, css);
})();
