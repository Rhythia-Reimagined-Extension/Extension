// =============================================
// Reimagined for Rhythia — Exodus ranking criteria
// =============================================
// /maps/criteria: Rhythia's Ranked mapping criteria. The text is the Markdown Rhythia keeps in its page code
// (criteriaMarkdown), read from there each time so it is never an old copy, cut into its numbered parts the way
// Rhythia cuts it and grouped as Rhythia groups them, then drawn by core/markdown.js.

var RhythiaX = RhythiaX || {};

(function () {
'use strict';
const K = () => RhythiaX.ExodusKit;
const {SITE, esc, slugify, REDUCED, rhythiaCode} = RhythiaX.ExodusKit;

// Rhythia's three groups of the numbered parts: [title, first part, part after the last].
const GROUPS = [['Requirements', 0, 5], ['Mapping', 5, 11], ['Evaluation', 11, Infinity]];

// The text of a template string the page code assigns to name (name=`…`).
function templateText(code, name) {
  const at = code.indexOf(`${name}=\``);
  if (at < 0) throw new Error(`Rhythia's page has no ${name}`);
  let out = '';
  for (let i = at + name.length + 2; i < code.length; i++) {
    const c = code[i];
    if (c === '`') return out;
    if (c === '\\') { const n = code[++i]; out += n === 'n' ? '\n' : n === 't' ? '\t' : n; continue; }
    if (c === '$' && code[i + 1] === '{') throw new Error(`${name} is not plain text`);
    out += c;
  }
  throw new Error(`${name} has no end`);
}
// As Rhythia reads it: what comes before the first part is the introduction, and each "# " heading starts a part.
function parse(src) {
  const t = src.replace(/\r\n/g, '\n').trim(), heads = [...t.matchAll(/^# (.+)$/gm)];
  const strip = s => s.replace(/^\s*---\s*$/gm, '').trim();
  const intro = strip(t.slice(heads[0]?.index ?? 0, heads[1]?.index ?? t.length).replace(/^# .+\n+/, ''));
  const parts = heads.slice(1).map((h, i) => {
    const [, n = '', title = h[1]] = h[1].trim().match(/^(\d+)\.\s*(.+)$/) || [];
    return {n, title: title.trim(), id: slugify(h[1]), body: strip(t.slice(h.index + h[0].length, heads[i + 2]?.index ?? t.length))};
  });
  return {intro, parts};
}
let textP = null;
function criteriaText() {
  if (!textP) { textP = rhythiaCode().then(code => parse(templateText(code, 'criteriaMarkdown'))); textP.catch(() => { textP = null; }); }
  return textP;
}

function criteria(host, ctx) {
  const R = host.shadowRoot, ac = new AbortController(), sig = {signal: ac.signal}, $ = s => R.querySelector(s);
  const ui = K().shell(R, sig);
  const S = {doc: null, err: ''};
  // A part's own headings sit under its title (an h3): "## " becomes an h4.
  const md = text => RhythiaX.ExodusMarkdown.md(text.replace(/^(#{1,4}) /gm, '##$1 '), {idPrefix: 'rc-'});
  const groups = () => GROUPS.map(([title, a, b]) => ({title, parts: S.doc.parts.slice(a, b)})).filter(g => g.parts.length);

  function nav() {
    return `<details class="w-navd" ${matchMedia('(min-width: 861px)').matches ? 'open' : ''}><summary>Jump to a part<small>${S.doc.parts.length} parts</small></summary>
      <nav class="w-nav rc-nav" aria-label="Ranking criteria parts">${groups().map(g => `<div class="w-grp"><span class="w-gt">${esc(g.title)}</span>${g.parts.map(p => `<a href="#rc-${esc(p.id)}"><i class="num">${esc(p.n)}</i>${esc(p.title)}</a>`).join('')}</div>`).join('')}</nav></details>`;
  }
  function doc() {
    if (S.err) return `<div class="empty"><b>The ranking criteria could not be loaded.</b>${esc(S.err)}<div style="margin-top:16px;display:flex;gap:8px;justify-content:center"><button class="btn primary" type="button" data-rc-retry>Try again</button><button class="btn" type="button" data-rc-native>Show Rhythia's page</button></div></div>`;
    if (!S.doc) return '<div class="skeleton" style="height:120px;border-radius:6px"></div><div class="skeleton" style="height:420px;border-radius:6px;margin-top:16px"></div>';
    return `${S.doc.intro ? `<div class="rc-intro md">${md(S.doc.intro)}</div>` : ''}
      ${groups().map(g => `<section class="rc-grp"><header><span class="cap">Criteria</span><h2>${esc(g.title)}</h2></header>
        ${g.parts.map(p => `<article class="rc-part" id="rc-${esc(p.id)}"><h3>${p.n ? `<i class="num">${esc(p.n)}</i>` : ''}${esc(p.title)}</h3><div class="md">${md(p.body)}</div></article>`).join('')}</section>`).join('')}`;
  }
  function fill() {
    const n = $('#rc-nav'), d = $('#rc-doc');
    if (n) n.innerHTML = S.doc ? nav() : '';
    if (d) d.innerHTML = doc();
  }
  function render() {
    $('#hero').innerHTML = '';
    $('#body').innerHTML = `<div class="b-page enter">
      <section class="container b-head"><div class="b-title"><img src="${SITE}/rankcrit.png" alt="" class="b-mascot"><div><span class="cap">Ranking</span><h1>Ranking Criteria</h1><p>Learn the requirements and guidelines for creating rankable maps.</p></div></div>
        <aside class="v-maps-links"><a class="btn" href="/maps/teamranked">Team Ranked</a><a class="btn" href="/maps">Maps</a></aside></section>
      <section class="container w-layout rc-layout"><div id="rc-nav"></div><div id="rc-doc" class="rc-doc">${doc()}</div></section><div style="height:96px"></div></div>`;
  }
  function load() {
    criteriaText().then(d => { S.doc = d; S.err = ''; }, () => { S.err = 'Rhythia’s page changed or did not load.'; }).then(() => {
      if (ac.signal.aborted) return;
      fill();
      if (location.hash) R.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView({block: 'start'});
    });
  }

  R.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#rc-"]');
    if (a) { e.preventDefault(); R.getElementById(decodeURIComponent(a.getAttribute('href').slice(1)))?.scrollIntoView({behavior: REDUCED ? 'auto' : 'smooth', block: 'start'}); return; }
    if (e.target.closest('[data-rc-retry]')) { S.err = ''; fill(); load(); return; }
    if (e.target.closest('[data-rc-native]')) ctx.showNative();
  }, sig);

  render();
  load();

  return {
    state: () => ({}), idle: () => true, relayout() {}, page() {},
    destroy() { ac.abort(); ui.hide(); },
  };
}

const css = `
.rc-layout{grid-template-columns:240px minmax(0,1fr)}
.rc-nav a{display:flex;align-items:center;gap:10px;padding:6px 10px;border-radius:3px;font-size:13.5px;color:var(--text-2)}
.rc-nav a:hover{color:var(--text);background:var(--panel-2)}
.rc-nav a i{flex:none;width:22px;font-style:normal;font-size:12px;font-weight:750;color:var(--muted);text-align:right}
.rc-doc{display:flex;flex-direction:column;gap:20px;min-width:0}
.rc-intro{padding:18px 22px;border-radius:6px;background:var(--panel);box-shadow:inset 0 0 0 1px var(--line),inset 4px 0 0 var(--accent)}
.rc-intro > :first-child{margin-top:0}.rc-intro > :last-child{margin-bottom:0}
.rc-grp{padding:22px 26px 8px;border-radius:6px;background:var(--panel);box-shadow:inset 0 0 0 1px var(--line)}
.rc-grp > header{padding-bottom:12px;border-bottom:var(--rule-w) solid var(--line)}
.rc-grp > header h2{margin:2px 0 0;font-size:24px;font-weight:800;letter-spacing:-.02em}
.rc-part{padding:20px 0;scroll-margin-top:90px}
.rc-part + .rc-part{border-top:var(--rule-w) solid var(--line)}
.rc-part h3{display:flex;align-items:center;gap:12px;margin:0 0 10px;font-size:18px;font-weight:750}
.rc-part h3 i{display:inline-grid;place-items:center;min-width:30px;height:30px;padding:0 6px;border-radius:4px;font-style:normal;font-size:14px;font-weight:800;color:var(--accent-2);background:var(--accent-soft)}
.rc-part h4{margin:18px 0 8px;font-size:15px;font-weight:750}
.rc-part .md > :first-child{margin-top:0}.rc-part .md > :last-child{margin-bottom:0}
@media (max-width:860px){.rc-layout{grid-template-columns:1fr}.rc-grp{padding:18px 18px 4px}}
`;

K().page('criteria', criteria, css);
})();
