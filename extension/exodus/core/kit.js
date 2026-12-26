// =============================================
// Reimagined for Rhythia — Exodus kit
// =============================================
// What the Exodus pages share: formatting, Rhythia's difficulty and status names, grades, titles and
// the social-link rule, mod art, the tooltip/toast shell, the watch on Rhythia's own dialogs, the
// map-file summary, one score row, a pager, and morph(), which brings a part of the page up to date in
// place instead of drawing it again. Its CSS holds the rules several pages draw with (page head,
// switch, map tiles, dialogs, the side list).
// Pages register themselves with page(name, view, css); the shell reads them from
// RhythiaX.ExodusPages and puts every page's CSS into its shadow root.

var RhythiaX = RhythiaX || {};

RhythiaX.ExodusKit = (function () {
'use strict';

const SITE = 'https://www.rhythia.com';
// Rhythia's Discord, linked from Home and the footer of every page.
const DISCORD = 'https://discord.com/invite/rhythiagame';
const DISCORD_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style="flex:none;fill:currentColor"><path d="M20.32 4.37A19.8 19.8 0 0 0 15.4 2.8a13.8 13.8 0 0 0-.63 1.3 18.4 18.4 0 0 0-5.52 0 13 13 0 0 0-.64-1.3 19.7 19.7 0 0 0-4.93 1.53C.53 9.05-.32 13.6.1 18.1a19.9 19.9 0 0 0 6.04 3.05c.49-.66.92-1.37 1.3-2.1a12.9 12.9 0 0 1-2.05-.98l.5-.39a14.2 14.2 0 0 0 12.2 0l.5.39c-.65.39-1.34.72-2.05.98.37.73.81 1.44 1.3 2.1a19.8 19.8 0 0 0 6.04-3.05c.5-5.2-.84-9.72-3.56-13.73ZM8.02 15.33c-1.18 0-2.16-1.08-2.16-2.42s.96-2.42 2.16-2.42c1.21 0 2.18 1.09 2.16 2.42 0 1.34-.96 2.42-2.16 2.42Zm7.97 0c-1.18 0-2.15-1.08-2.15-2.42s.95-2.42 2.15-2.42c1.21 0 2.18 1.09 2.16 2.42 0 1.34-.95 2.42-2.16 2.42Z"/></svg>';
const Data = () => RhythiaX.ExodusData;
const esc = RhythiaX.escapeHtml, fmt = RhythiaX.formatFixed;
const pct = (n, d = 0) => `${fmt(n * 100, d)}%`;
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Rhythia stores some times without a zone; those are UTC.
const when = iso => { const s = String(iso || ''); return new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : s.replace(' ', 'T') + 'Z'); };
const ago = iso => {
  const s = Math.max(0, (Date.now() - when(iso).getTime()) / 1000);
  for (const [sec, n] of [[31536000, 'year'], [2592000, 'month'], [604800, 'week'], [86400, 'day'], [3600, 'hour'], [60, 'minute']])
    if (s >= sec) { const v = Math.floor(s / sec); return `${v} ${n}${v > 1 ? 's' : ''} ago`; }
  return 'just now';
};
const fullDate = iso => when(iso).toLocaleString('en-GB', {day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'});
// How long until a deadline (a date, its text or ms since the epoch): 'expired', or '3 months left'.
const timeLeft = deadline => {
  const t = Math.ceil((new Date(deadline) - Date.now()) / 864e5);
  if (t <= 0) return 'expired';
  const [n, u] = t >= 365 ? [Math.max(1, Math.round(t / 365)), 'year'] : t >= 30 ? [Math.max(1, Math.round(t / 30)), 'month'] : [t, 'day'];
  return `${n} ${u}${n === 1 ? '' : 's'} left`;
};
const mmss = ms => { const s = Math.max(0, Math.round((ms || 0) / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
// Rhythia's difficulty badges: 1 Easy, 2 Medium, 3 Hard, 5 Tasukete, 0 N/A, anything else Logic.
const DIFF = {0: ['N/A', 'var(--muted)'], 1: ['Easy', '#3bbf7d'], 2: ['Medium', '#d8970a'], 3: ['Hard', '#e5484d'], 5: ['Tasukete', '#cbd5e1']};
const diff = n => DIFF[n] || ['Logic', '#a26bdc'];
// Rhythia's statuses by the names its answers use: APPROVED is what its pages call Legacy.
const STATUS = {RANKED: ['Ranked', '#60a5fa'], QUALIFIED: ['Qualified', '#a78bfa'], UNRANKED: ['Unranked', 'var(--muted)'], APPROVED: ['Legacy', 'var(--muted)']};
const status = m => STATUS[m?.qualified && m.status !== 'RANKED' ? 'QUALIFIED' : m?.status] || STATUS.UNRANKED;
// A score's grade by the rule both looks share (shared/grades.js): Rhythia's own letter when it sent one,
// F for a play marked as failed, otherwise the letter for the accuracy and misses.
const grade = (acc, misses, letter, failed) => RhythiaX.Grades.of({letter, accuracy: Number(acc), misses, failed});
// Rhythia's titles (art in /titles/), lowest first, by the rule both looks share (shared/game-terms.js: the RP each
// one starts at, Grandmaster for more than 10,000 RP and the top 30), with Exodus' colour for each and a shorter
// name where space is tight.
const TITLE_LOOK = {novice: {c:'#7ED54F'}, expert: {c:'#04A0B6'}, candidate_master: {short:'Cand. Master', c:'#C26F38'}, master: {c:'#B6463A'},
  candidate_grandmaster: {short:'Cand. GM', c:'#A35BC0'}, grandmaster: {c:'#A3ABB9'}};
const TITLES = RhythiaX.GameTerms.TITLES.map(t => ({...t, ...TITLE_LOOK[t.id]}));
const titleIndex = RhythiaX.GameTerms.titleIndex;
// The title Rhythia shows next to a name (undefined for an RP below 0 or not a number).
const titleOf = (rp, position) => (rp >= 0 ? TITLES[titleIndex(rp, position)] : undefined);
// About me's social links are trailing comments, <!--rhythia-social:URL--> for the first, then -2, -3 …
// aboutLinks(raw): the links by place (decoded; a missing place is a hole); withoutLinks(raw): the text without them.
const SOCIAL_COMMENT = /\n?<!--rhythia-social(?:-(\d+))?:(.*?)-->/gi;
const aboutLinks = raw => {
  const out = [];
  for (const m of String(raw || '').matchAll(SOCIAL_COMMENT)) { try { out[(Number(m[1]) || 1) - 1] = decodeURIComponent(m[2]); } catch (_) { out[(Number(m[1]) || 1) - 1] = m[2]; } }
  return out;
};
const withoutLinks = raw => String(raw || '').replace(SOCIAL_COMMENT, '').trimEnd();
// Rhythia accepts social links to these sites only, over https.
const SOCIAL_HOSTS = Object.freeze(['discord.com', 'discord.gg', 't.me', 'telegram.me', 'youtube.com', 'youtu.be', 'twitch.tv', 'x.com', 'twitter.com', 'github.com', 'instagram.com', 'tiktok.com', 'facebook.com', 'steamcommunity.com']);
// A typed social link as it is saved: '' for a blank one, null when it is not an https link to one of
// SOCIAL_HOSTS (www. left out, subdomains allowed), otherwise the link written out in full.
const socialLink = value => {
  const t = String(value || '').trim();
  if (!t) return '';
  try {
    const u = new URL(t), h = u.hostname.toLowerCase().replace(/^www\./, '');
    return u.protocol === 'https:' && SOCIAL_HOSTS.some(d => h === d || h.endsWith(`.${d}`)) ? u.toString() : null;
  } catch (_) { return null; }
};
// Each mode: its name, its icon, then the player fields of its RP, position and change.
const MODES = {normal: ['Lock', 'lock.png', 'rp', 'position', 'change'], spin: ['Spin', 'spincam.png', 'spinRp', 'spinPosition', 'spinChange'], vr: ['VR', 'vr.png', 'vrRp', 'vrPosition', 'vrChange']};
// Rhythia's mod art (as on its score pages): the picture's name, then the mod's. Rhythia shows no other mod, Pitch lock
// included, and neither does Exodus.
const MOD_ART = {hardrock: ['hardrock', 'Hard Rock'], nofail: ['nofail', 'No Fail'], suddendeath: ['suddendeath', 'Sudden Death'], autorestart: ['aurorestart', 'Auto Restart'],
  chaos: ['chaos', 'Chaos'], '360': ['360', '360'], vr: ['vr', 'Virtual Reality'], spin: ['spin', 'Spin'], ghost: ['ghost', 'Ghost'],
  mirrorx: ['mirrorx', 'Mirror X'], mirrory: ['mirrory', 'Mirror Y'], mirrorxy: ['mirrorxy', 'Mirror XY']};
// A mod in any of the forms it comes in (mod_sudden_death, Sudden Death, mod_full_360) as one key of MOD_ART.
const MOD_SAME = {mirror: 'mirrorx', full360: '360'};
const modKey = m => { const k = String(m).toLowerCase().replace(/^mod[_\s-]*/, '').replace(/[\s_-]+/g, ''); return MOD_SAME[k] || k; };
const modName = k => MOD_ART[k][1];
// A play's mods with art, as keys; Mirror X and Mirror Y together are Mirror XY, as on Rhythia.
function modKeys(s) {
  const ks = new Set((s.mods || []).map(modKey));
  if (ks.has('mirrorx') && ks.has('mirrory')) { ks.delete('mirrorx'); ks.delete('mirrory'); ks.add('mirrorxy'); }
  return [...ks].filter(k => MOD_ART[k]);
}
const SPEED_ART = {'0.75': 'minusminusminus', '0.80': 'minusminus', '0.87': 'minus', '1.15': 'plus', '1.25': 'plusplus', '1.35': 'plusplusplus', '1.45': 'plusplusplusplus'};
const SPEED_C = {'1.45': 'var(--sp145)', '1.35': 'var(--sp135)', '1.25': 'var(--sp125)', '1.15': 'var(--sp115)', '0.87': 'var(--sp087)', '0.80': 'var(--sp080)', '0.75': 'var(--sp075)'};
// A speed mod (k: '1.15' and so on) as Rhythia's art for it.
const speedChip = k => `<span class="mc spdc" style="--c:${SPEED_C[k] || 'var(--sp100)'}" data-tip="<b>Speed ${k}×</b><small>Mod</small>">${SPEED_ART[k] ? `<img src="${SITE}/modspeed${SPEED_ART[k]}.png" alt="${k}×">` : `${k}×`}</span>`;
// A play's speed and mods as Rhythia's art, Spin also when only the play's flag says so; none: what shows without any.
function mods(s, none = '<span class="cap">—</span>') {
  const k = Number(s.speed || 1).toFixed(2), keys = modKeys(s);
  if (s.spin && !keys.includes('spin')) keys.push('spin');
  const out = keys.map(m => { const [art, label] = MOD_ART[m]; return `<span class="mc" data-tip="<b>${label}</b><small>Mod</small>"><img src="${SITE}/mod${art}.png" alt="${label}"></span>`; });
  if (k !== '1.00') out.unshift(speedChip(k));
  return out.length ? `<span class="mods">${out.join('')}</span>` : none;
}
const ico = id => `<svg class="ico" aria-hidden="true"><use href="#i-${id}"/></svg>`;
const flag = c => c ? `<img class="v-flag" src="${SITE}/flags/${esc(c)}.svg" alt="${esc(c)}">` : '';

// ─── Country picker (leaderboards, map leaderboards) ───
const CODES = 'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW'.split(' ');
const REGION = new Intl.DisplayNames(['en'], {type: 'region'});
// A code Rhythia sent that is no region code at all makes of() throw: it is shown as it is.
const countryName = c => { try { return REGION.of(c); } catch (_) { return c; } };
let COUNTRIES = null;
// Line icons only: a globe for Global, a chevron, a check for the chosen country.
const GLOBE = '<svg class="b-globe" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/></svg>';
const CHEVRON = '<svg class="b-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
const CHECK = '<svg class="b-check" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
const flagImg = c => c ? `<img class="b-fl" src="${SITE}/flags/${esc(c)}.svg" alt="" data-code="${esc(c)}">` : GLOBE;
// Global and every country, searchable, the player's own country first. R: the shadow root; current() and
// mine() give the chosen and the player's country ('' is Global); pick(code) is called with a new choice;
// redraw() repaints the part that holds html(). One picker per page.
function countryPicker(R, {current, mine = () => '', pick, redraw, signal}) {
  let st = {open: false, q: '', i: -1};
  const $ = s => R.querySelector(s);
  function items() {
    COUNTRIES ||= CODES.map(c => [c, countryName(c)]).sort((a, b) => a[1].localeCompare(b[1]));
    const qq = st.q.trim().toLowerCase(), cur = current(), own = mine();
    const match = ([c, n]) => !qq || n.toLowerCase().includes(qq) || c.toLowerCase() === qq;
    const item = (c, n) => `<button type="button" role="option" class="b-cp-item" aria-selected="${cur === c}" data-flag="${esc(c)}">${flagImg(c)}<span>${esc(n)}</span>${cur === c ? CHECK : ''}</button>`;
    const head = t => `<div class="b-cp-sec">${t}</div>`;
    let out = '';
    if (!qq || 'global'.includes(qq)) out += item('', 'Global');
    if (own && match([own, countryName(own)])) out += head('Your country') + item(own, countryName(own));
    const all = COUNTRIES.filter(match);
    if (all.length) out += head(qq ? `${all.length} ${all.length === 1 ? 'country' : 'countries'}` : 'All countries') + all.map(([c, n]) => item(c, n)).join('');
    return out || '<p class="cap b-cp-none">No country matches.</p>';
  }
  function html() {
    const c = current(), label = c ? esc(countryName(c)) : 'Global';
    return `<div class="b-cp ${st.open ? 'open' : ''}"><button class="b-cp-btn" type="button" data-cp aria-haspopup="listbox" aria-expanded="${st.open}" aria-label="Country: ${label}">${flagImg(c)}<span>${label}</span>${CHEVRON}</button>${st.open ? `<div class="b-cp-pop" role="dialog" aria-label="Choose a country">
      <label class="field b-cp-q"><svg class="ico" aria-hidden="true"><use href="#i-search"/></svg><span class="sr">Search countries</span><input id="b-cp-q" type="search" placeholder="Search countries" autocomplete="off" value="${esc(st.q)}"></label>
      <div class="b-cp-list" role="listbox" id="b-cp-list">${items()}</div></div>` : ''}</div>`;
  }
  function open(v) {
    st = {open: v, q: '', i: -1};
    redraw();
    if (!v) return;
    $('#b-cp-q')?.focus();
    $('.b-cp-item[aria-selected="true"]')?.scrollIntoView({block: 'center'});
  }
  function move(step) {
    const list = [...R.querySelectorAll('.b-cp-item')];
    if (!list.length) return;
    st.i = (st.i + step + list.length) % list.length;
    list.forEach((b, i) => b.classList.toggle('on', i === st.i));
    list[st.i].scrollIntoView({block: 'nearest'});
  }
  R.addEventListener('click', e => {
    if (st.open && !e.target.closest('.b-cp')) open(false);
    if (e.target.closest('[data-cp]')) return open(!st.open);
    const f = e.target.closest('.b-cp-item[data-flag]');
    if (f) { const c = f.dataset.flag; open(false); if (c !== current()) pick(c); }
  }, {signal});
  R.addEventListener('input', e => {
    if (e.target.id !== 'b-cp-q') return;
    st.q = e.target.value; st.i = -1;
    $('#b-cp-list').innerHTML = items();
  }, {signal});
  R.addEventListener('keydown', e => {
    if (!st.open) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); return move(e.key === 'ArrowDown' ? 1 : -1); }
    if (e.key === 'Enter') { e.preventDefault(); const list = R.querySelectorAll('.b-cp-item'); (list[st.i] || (st.q ? list[0] : null))?.click(); return; }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); open(false); $('[data-cp]')?.focus(); }
  }, {signal});
  // A flag Rhythia does not have shows its code instead.
  R.addEventListener('error', e => {
    const img = e.target;
    if (img?.tagName !== 'IMG' || !img.classList.contains('b-fl')) return;
    const b = document.createElement('b'); b.className = 'b-fl code'; b.textContent = img.dataset.code || ''; img.replaceWith(b);
  }, {capture: true, signal});
  return {html, open, get isOpen() { return st.open; }};
}

// ─── Menus in place of <select> (Scores filters, Compare, the skin picker) ───
// One per mount for any number of menus. html(cfg) draws a menu: cfg {id, label (for screen readers), value,
// options: [{value, label, hint, count, sec}], cls, on (marks a filter in use), none (the label for '')}; sec
// starts a section with that heading, hint is a short line under the label, count a number on the right. The
// button carries the id and the chosen value, so picking fires 'change' on it as a <select> would and the
// page's own change handler reads e.target.id and e.target.value. An open menu stays open across a redraw.
// Every part of a page asks for the same one (a shadow root has one, until its signal ends), so only one
// menu is open at a time.
const MENUS = new WeakMap();
function menuSelect(R, {signal}) {
  const had = MENUS.get(R);
  if (had && !had.signal.aborted) return had.api;
  const cfgs = new Map();
  let openId = '', hi = -1;
  const wrapOf = id => R.querySelector(`.mn[data-mn="${CSS.escape(id)}"]`);
  const optsOf = id => [...(wrapOf(id)?.querySelectorAll('.mn-opt') || [])];
  const labelOf = c => c.options.find(o => String(o.value) === String(c.value))?.label ?? c.none ?? '';
  function pop(c) {
    const items = c.options.map((o, i) => `${o.sec ? `<div class="mn-sec" role="presentation">${esc(o.sec)}</div>` : ''}<button type="button" role="option" class="mn-opt ${o.count === 0 ? 'zero' : ''}" data-i="${i}" aria-selected="${String(o.value) === String(c.value)}"><span class="mn-l"><b>${esc(o.label)}</b>${o.hint ? `<small>${esc(o.hint)}</small>` : ''}</span>${o.count != null ? `<span class="mn-n num">${fmt(o.count)}</span>` : ''}${String(o.value) === String(c.value) ? CHECK : '<i class="mn-ck"></i>'}</button>`).join('');
    return `<div class="mn-pop" role="listbox" id="mn-pop-${esc(c.id)}" aria-label="${esc(c.label)}">${items}</div>`;
  }
  function html(c) {
    cfgs.set(c.id, c);
    const open = openId === c.id;
    return `<div class="mn ${open ? 'open' : ''} ${c.cls || ''}" data-mn="${esc(c.id)}"><button type="button" class="field mn-btn ${c.on ? 'on' : ''}" id="${esc(c.id)}" value="${esc(c.value ?? '')}" aria-haspopup="listbox" aria-expanded="${open}" aria-label="${esc(c.label)}: ${esc(labelOf(c))}"><span>${esc(labelOf(c))}</span>${CHEVRON}</button>${open ? pop(c) : ''}</div>`;
  }
  function mark(i) {
    const list = optsOf(openId);
    if (!list.length) return;
    hi = (i + list.length) % list.length;
    list.forEach((b, k) => b.classList.toggle('on', k === hi));
    list[hi].scrollIntoView({block: 'nearest'});
  }
  function close(focus) {
    const id = openId, w = id && wrapOf(id);
    openId = ''; hi = -1;
    if (!w) return;
    w.classList.remove('open'); w.querySelector('.mn-pop')?.remove();
    const b = w.querySelector('.mn-btn'); b.setAttribute('aria-expanded', 'false');
    if (focus) b.focus();
  }
  function open(id) {
    if (openId) close(false);
    const w = wrapOf(id), c = cfgs.get(id);
    if (!w || !c) return;
    openId = id;
    w.classList.add('open'); w.querySelector('.mn-btn').setAttribute('aria-expanded', 'true');
    w.insertAdjacentHTML('beforeend', pop(c));
    // Near the right edge the list opens leftwards, so it stays on screen.
    const p = w.querySelector('.mn-pop'), r = w.getBoundingClientRect();
    p.classList.toggle('right', r.left + Math.max(p.offsetWidth, 260) > innerWidth - 12);
    mark(Math.max(0, c.options.findIndex(o => String(o.value) === String(c.value))));
  }
  function choose(i) {
    const id = openId, c = cfgs.get(id), o = c?.options[i];
    close(true);
    // c.again: choosing the value in use fires 'change' too (an order that turns round when chosen again).
    if (!o || (String(o.value) === String(c.value) && !c.again)) return;
    // The button shows the choice at once, for a page that does not draw the menu again after a change.
    c.value = o.value;
    const b = R.getElementById(id);
    b.value = String(o.value);
    b.querySelector('span').textContent = o.label;
    b.setAttribute('aria-label', `${c.label}: ${o.label}`);
    b.dispatchEvent(new Event('change', {bubbles: true}));
  }
  R.addEventListener('click', e => {
    const opt = e.target.closest('.mn-opt');
    if (opt) return choose(Number(opt.dataset.i));
    const btn = e.target.closest('.mn-btn');
    if (btn) { const id = btn.closest('.mn').dataset.mn; return openId === id ? close(true) : open(id); }
    if (openId && !e.target.closest('.mn')) close(false);
  }, {signal});
  R.addEventListener('keydown', e => {
    const btn = e.target.closest?.('.mn-btn');
    if (!openId) { if (btn && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); open(btn.closest('.mn').dataset.mn); } return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); return mark(hi + (e.key === 'ArrowDown' ? 1 : -1)); }
    if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); return mark(e.key === 'Home' ? 0 : -1); }
    if (e.key === 'Enter' || e.key === ' ') { if (hi >= 0) { e.preventDefault(); choose(Number(optsOf(openId)[hi].dataset.i)); } return; }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return close(true); }
    if (e.key === 'Tab') return close(false);
    // A letter moves to the next option that starts with it.
    if (e.key.length === 1 && /\S/.test(e.key)) {
      const list = optsOf(openId), k = e.key.toLowerCase();
      for (let s = 1; s <= list.length; s++) { const j = (hi + s) % list.length; if (list[j].querySelector('b').textContent.trim().toLowerCase().startsWith(k)) return mark(j); }
    }
  }, {signal});
  const api = {html, close: () => close(false), get openId() { return openId; }};
  MENUS.set(R, {signal, api});
  return api;
}

// A picture's address as a whole CSS url("…") token for a style attribute: escaped for a double-quoted
// CSS string first (backslash, quote, line breaks and other control characters), then for the attribute,
// so no address can close the string and add declarations of its own.
// Rhythia's notice before community maps or skins, acknowledged for a week under Rhythia's own key, so either site counts.
const noticeOk = key => { try { const v = JSON.parse(localStorage.getItem(key) || 'null'); return v?.version === 1 && v.expiresAt > Date.now(); } catch (_) { return false; } };
const acceptNotice = key => { try { localStorage.setItem(key, JSON.stringify({version: 1, expiresAt: Date.now() + 7 * 864e5})); } catch (_) {} };
const cssUrl = v => esc(`url("${String(v ?? '').replace(/[\\"]/g, c => '\\' + c).replace(/[\u0000-\u001F\u007F]/g, c => `\\${c.charCodeAt(0).toString(16)} `)}")`);
const av = (url, cls = 'v-av') => `<i class="${cls}" style="background-image:${cssUrl(url || '')}"></i>`;
const accTxt = a => a == null ? '—' : `${fmt(a, 2)}%`;

// Tooltips: data-tip holds <b>…</b><small>…</small>. The browser decodes the attribute, so text that was
// escaped once is markup again; only <b>, <small> and <br> are rebuilt, everything else becomes plain text.
const TIP_TAGS = new Set(['B', 'SMALL', 'BR']);
function fillTip(el, html) {
  const copy = (from, to) => from.childNodes.forEach(n => {
    if (n.nodeType === 3) to.append(n.data);
    else if (n.nodeType === 1 && TIP_TAGS.has(n.tagName)) copy(n, to.appendChild(document.createElement(n.tagName.toLowerCase())));
    else if (n.nodeType === 1) to.append(n.textContent);
  });
  el.replaceChildren();
  copy(new DOMParser().parseFromString(String(html ?? ''), 'text/html').body, el);
}

// Tooltips: shown over anything with data-tip in the shadow root (above it, or below it near the top), gone on scroll.
function tips(R, sig) {
  const tip = R.getElementById('tip');
  const show = t => {
    fillTip(tip, t.dataset.tip); tip.classList.add('on');
    const r = t.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    let y = r.top - h - 8; if (y < 64) y = r.bottom + 8;
    tip.style.left = Math.min(innerWidth - w - 8, Math.max(8, r.left + r.width / 2 - w / 2)) + 'px'; tip.style.top = y + 'px';
  };
  const hide = () => tip.classList.remove('on');
  R.addEventListener('pointerover', e => { const t = e.target.closest?.('[data-tip]'); t ? show(t) : hide(); }, sig);
  addEventListener('scroll', hide, {passive: true, ...sig});
  return {hide};
}
// Why a Rhythia call failed, for a player: Rhythia's own reason without the call's name (data.js throws
// "name: reason"), or a plain line when all there is to say is an HTTP status or a lost connection.
const failure = err => {
  const m = String(err?.message || err || '').replace(/^\w+: /, '');
  return !m || /^HTTP \d|failed to fetch|networkerror/i.test(m) ? 'Rhythia did not answer. Try again.' : m;
};
// A short message in the shell's #toast. The timer belongs to the toast element, so a message from one part
// of the page is never hidden early by another part's older one.
const toastTimers = new WeakMap();
function toast(R, m) {
  const t = R.getElementById('toast'); t.textContent = m; t.classList.add('on');
  clearTimeout(toastTimers.get(t)); toastTimers.set(t, setTimeout(() => t.classList.remove('on'), 2600));
}

// Rhythia's own button (or link, with sel '#root a, #root button') named label, by its aria-label or text.
const nativeEl = (label, sel = '#root button') => [...document.querySelectorAll(sel)].find(b => (b.getAttribute('aria-label') || b.textContent || '').trim() === label);

// Runs fn(el) once find() gives an element of Rhythia's page (its dialogs included) as it draws it, watching
// the page instead of asking again and again; after ms without one it stops and runs late(). Returns stop().
function whenEl(find, ms, fn, late) {
  const now = find();
  if (now) { fn(now); return () => {}; }
  const stop = () => { watch.disconnect(); clearTimeout(timer); };
  const watch = new MutationObserver(() => { const el = find(); if (el) { stop(); fn(el); } });
  const timer = setTimeout(() => { stop(); late?.(); }, ms);
  watch.observe(document.body, {childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-label']});
  return stop;
}

// Tooltip, toast and Rhythia's own links/buttons, the same in every view.
function shell(R, sig) {
  const {hide} = tips(R, sig);
  const say = m => toast(R, m);
  // Rhythia's Download is a link and its Copyright Report a button; both open Rhythia's own flow.
  const native = label => {
    const el = nativeEl(label, '#root a, #root button');
    if (el) { el.click(); return true; }
    return false;
  };
  R.addEventListener('click', e => {
    const b = e.target.closest?.('[data-native-click]');
    if (b && !native(b.dataset.nativeClick)) say('Rhythia is still loading. Try again in a moment.');
  }, sig);
  return {hide, toast: say, native};
}

// The slot Rhythia's player is laid over, with its loading steps until it is there (core/dock.js fills them in).
const SLOT_FIRST = 'Opening Rhythia’s player';
const slot = () => `<div class="v-dock" id="v-dock"><div class="v-load" role="status" data-first="${SLOT_FIRST}"><b>${SLOT_FIRST}</b><span class="cap num"></span><i class="v-loadbar"><i></i></i></div></div>`;

// How a map plays, as the history service answers it (ExodusData.mapPlays): tags, the share of each kind,
// a few numbers; the map page adds the parts and the density line (pages/map.js). The names, tips and whole
// percentages are the ones both looks use (shared/game-terms.js).
const {MOVES: KIND, tagsOf, wholes} = RhythiaX.GameTerms;
function playsHtml(p, speed = 1) {
  if (!p) return '';
  const c = p.plays || {}, sh = c.share || {stream: p.stream, jump: p.jump, tech: p.tech};
  const s = {jump: Number(sh.jump) || 0, stream: Number(sh.stream) || 0, tech: Number(sh.tech) || 0}, kinds = Object.keys(KIND).filter(k => s[k] > .005);
  // A map answered without its tags (the service's canary maps) shows its type and Quantum.
  const tags = tagsOf(p);
  const share = Object.fromEntries(wholes(kinds.map(k => s[k])).map((v, i) => [kinds[i], `${v}%`]));
  const bar = kinds.map(k => `<i class="k-${k}" style="flex:${s[k]}" data-tip="<b>${KIND[k][0]} · ${share[k]} of the notes</b><small>${KIND[k][1]}</small>"></i>`).join('');
  const at = speed !== 1 ? ` at ${fmt(speed, 2)}×` : '';
  const facts = [
    ['Notes per second' + at, p.nps != null ? fmt(p.nps * speed, 1) : '—', ''],
    ['Busiest second' + at, p.peakNps != null ? `${fmt(p.peakNps * speed, 0)} notes` : '—', 'Most notes in any one second'],
    ['Fastest stream' + at, c.fastestStream ? `${fmt(c.fastestStream * speed, 1)} notes/s` : '—', ''],
    ['Longest stream', p.longestStreamMs ? `${fmt(p.longestStreamMs / 1000 / speed, 1)} s` : '—', ''],
    ['Off-grid notes', c.offGrid != null ? pct(c.offGrid) : '—', 'Notes away from the 3×3 grid'],
  ];
  return `<div class="v-plays">
    <div class="v-tags">${tags.map(t => `<span class="v-tag k-${t.k}" data-tip="<b>${esc(t.label)}</b><small>${esc(t.tip)}</small>">${esc(t.label)}</span>`).join('')}</div>
    <div class="v-share" aria-label="${kinds.map(k => `${KIND[k][0]} ${share[k]}`).join(', ')}">${bar}</div>
    <div class="v-legend">${kinds.map(k => `<span data-tip="<b>${KIND[k][0]}</b><small>${KIND[k][1]}</small>"><i class="k-${k}"></i>${KIND[k][0]} ${share[k]}</span>`).join('')}</div>
    <div class="v-facts">${facts.map(([l, v, t]) => `<div ${t ? `data-tip="<b>${esc(l)}</b><small>${esc(t)}</small>"` : ''}><small>${esc(l)}</small><b class="num">${v}</b></div>`).join('')}</div>
  </div>`;
}
const playsNote = 'Shares are by note count.';
// The map and score pages' part when there is no chart: online history off (with its button), or a map the
// history service has not read. plays is ExodusData.mapPlays' answer (null without online history).
// A Turn on online history button (data-online): off while the choice is asked (shared/community-consent.js), back
// on with a note when it was not turned on, then done(). signal is the page's: once the choice is made the shell
// draws the page again, and a page that is gone by then does nothing more (the new one shares its frame).
// False when the button is already busy.
function turnOnline(btn, e, say, done, signal) {
  if (!btn || btn.disabled) return false;
  btn.disabled = true;
  RhythiaX.CommunityConsentNotice.turnOn(e).then(ok => {
    if (signal?.aborted) return;
    if (!ok) { btn.disabled = false; say('Online history not turned on. Try again.'); return; }
    done?.();
  });
  return true;
}
// Without online history and with map types worked out in this browser (state 'basic'): the type and Quantum,
// marked approximate, above the same offer.
// The main map type of a top, in the same words everywhere (Playstyle, Near your rank, Compare): "Mostly" from
// half of the maps on, "Most often" below. word: the type's plural, lower case.
const typeLead = (word, n, of) => `${n * 2 >= of ? 'Mostly' : 'Most often'} <b>${word}</b> · ${fmt(n)} of ${fmt(of)}`;
// The ranks whose top 100 the history server keeps (its daily and weekly reads): Near your rank and Playstyle's skills.
const NEAR_TOP = 5000;
const BASIC_TIP = 'Worked out in this browser from the map file, without online history. Online history tells Techs and how the map plays.';
function basicTags(p) {
  const tags = tagsOf({kind: p.kind, quantum: p.quantum});
  return `<div class="v-tags">${tags.map(t => `<span class="v-tag k-${t.k}" data-tip="<b>${esc(t.label)} · approximate</b><small>${BASIC_TIP}</small>">${esc(t.label)}</span>`).join('')}<span class="cap">Approximate</span></div>`;
}
function playsMissing(plays) {
  if (plays?.state === 'basic') return `<div class="v-plays">${basicTags(plays)}</div>${playsMissing(null)}`;
  if (!plays) return `<div class="v-tneed"><b>How a map plays comes from online history</b><p>Reimagined's history service reads each map and tells how it plays: its type, its parts and how dense it is. Turning it on uses online history everywhere; only the public IDs of the players and maps you open and a random number for this copy of Reimagined go to the service.</p><button class="btn" type="button" data-online>Turn on online history</button></div>`;
  const say = {pending: 'Reimagined has not read this map yet. It is read within a day.', queued: 'Reimagined will read this map within a day.',
    full: 'Reimagined is reading many new maps today. Try again tomorrow.', missing: 'Rhythia no longer has this map file.',
    unreadable: 'Reimagined could not read this map file.'}[plays.state];
  return `<p class="cap">${say || 'Reimagined has not read this map.'}</p>`;
}

// Rhythia's map preview and score replay, reached through the page-world bridge (core/bridge.js).
// The preview's speeds: half and a quarter speed for slow practice, then the game's own speed mods (SPEED_ART).
const PREVIEW_SPEEDS = [.25, .5, .75, .8, .87, 1, 1.15, 1.25, 1.35, 1.45];
// A replay plays at the speed it was played at; these slow it down from there (a 1.45× play at 0.5× runs at 0.725×).
const REPLAY_SPEEDS = [1, .75, .5];
// A speed as the game writes it: its mods with two decimals (0.80×), others as they are (0.5×).
const speedLabel = v => (Number(v).toFixed(2) in SPEED_ART ? Number(v).toFixed(2) : String(Number(v)));
function ask(op, value, extra = {}) {
  return new Promise(done => {
    const id = Math.random().toString(36).slice(2);
    const on = e => {
      let d; try { d = JSON.parse(String(e.detail)); } catch (_) { return; }
      if (d.id !== id) return;
      document.removeEventListener('rhythiax:exodus-player-state', on); clearTimeout(t); done(d);
    };
    const t = setTimeout(() => { document.removeEventListener('rhythiax:exodus-player-state', on); done({ok: false}); }, 600);
    document.addEventListener('rhythiax:exodus-player-state', on);
    document.dispatchEvent(new CustomEvent('rhythiax:exodus-player', {detail: JSON.stringify({id, op, value, ...extra})}));
  });
}

// A player's standing, by the rule of Rhythia's own profile page. ban: 'excluded', 'restricted', 'silenced' or ''.
// inactive: no score for 30 days in the lists Rhythia looks at (lastDay, top, reign, vrRecent, spinRecent), or
// none at all; such a player has no rank until the next score. An excluded account is never called inactive.
// last: the newest of those scores (ms), or null.
const INACTIVE_MS = 30 * 864e5;
function accountState(user, scores, now = Date.now()) {
  const times = ['lastDay', 'top', 'reign', 'vrRecent', 'spinRecent'].flatMap(k => scores?.[k] || [])
    .map(s => new Date(s.created_at).getTime()).filter(Number.isFinite);
  const last = times.length ? Math.max(...times) : null;
  const ban = ['excluded', 'restricted', 'silenced'].includes(user?.ban) ? user.ban : '';
  return {ban, inactive: Boolean(user?.id) && ban !== 'excluded' && (last == null || now - last > INACTIVE_MS), last};
}

// Map comments, by Rhythia's own rules: at most 256 characters and 6 lines; before posting, line breaks
// become \n, spaces at line ends go and three or more line breaks become one blank line.
const COMMENT_MAX = 256, COMMENT_LINES = 6;
const cleanComment = t => String(t || '').replace(/\r\n?|[\u2028\u2029]/g, '\n').replace(/[^\S\n]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim();
const commentLines = t => (t ? t.split('\n').length : 0);
// Comments as Rhythia lays them out: newest first, each followed by its replies (one level), oldest first.
// A reply whose comment is not in the list stands on its own, so nothing goes missing.
function commentThread(list) {
  const t = c => new Date(c.at).getTime() || 0;
  const ids = new Set(list.map(c => c.id));
  const top = list.filter(c => c.parentId == null || !ids.has(c.parentId)).sort((a, b) => t(b) - t(a));
  return top.flatMap(c => [{...c, reply: false}, ...(c.parentId == null ? list.filter(r => r.parentId === c.id).sort((a, b) => t(a) - t(b)).map(r => ({...r, reply: true})) : [])]);
}

// One leaderboard row: place, player, RP, accuracy, misses, mods, when. Links to the score.
function row(x, place, me = false) {
  return `<a class="v-row ${me ? 'me' : ''}" href="/score/${esc(x.id)}">
    <span class="pos num ${place <= 3 ? 'p' + place : ''}">${fmt(place)}</span>
    <span class="who">${flag(x.flag)}${av(x.avatar)}<b>${esc(x.username)}</b>${x.clan ? `<span class="tag">${esc(x.clan.acronym)}</span>` : ''}</span>
    <span class="rp num">${fmt(x.rp)} <small>RP</small></span><span class="acc num">${accTxt(x.acc)}</span>
    <span class="mi num ${x.misses ? 'bad' : ''}">${fmt(x.misses)}<small> ✕</small></span>${mods(x)}
    <span class="at" data-tip="<b>${esc(fullDate(x.at))}</b>">${esc(ago(x.at))}</span></a>`;
}

const slugify = t => String(t).toLowerCase().replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-');
// Rhythia's page code as text: some of its lists and texts live only there (the wiki's article list, the ranking
// criteria). Each caller keeps what it reads from it; the browser keeps the file itself.
async function rhythiaCode() {
  const src = document.querySelector('script[type="module"][src*="/assets/index-"]')?.src;
  if (!src) throw new Error('no bundle');
  const res = await fetch(src);
  if (!res.ok) throw new Error(`bundle: HTTP ${res.status}`);
  return res.text();
}
// Markdown flattened to plain words, for search (the wiki and the changelog).
const plainText = t => String(t).replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/<[^>]+>/g, ' ').replace(/[#>*_`~|:-]/g, ' ').replace(/\s+/g, ' ').trim();

// One map in a grid of map tiles (the map list and a profile's Maps): art, difficulty and stars, the status
// when it is not Ranked, and the title on its plate.
// A map without a known difficulty or status (a Legacy map of Near your rank) shows neither; m.note, when there is
// one, takes the place of the play count (with m.noteTip on hover).
const mapTile = (m, i) => { const [dl, dc] = diff(m.difficulty), [sl, sc] = status(m), flag = (Boolean(m.status) && m.status !== 'RANKED') || m.qualified; return `<a class="h-map" href="/maps/${esc(m.id)}" style="--i:${Math.min(i, 24)}">
  <span class="art" style="background-image:${cssUrl(m.img)}"></span>
  <span class="chips">${m.difficulty == null ? '<span></span>' : `<span class="h-diff" style="--c:${dc}">${dl}</span>`}<span class="h-right"><span class="h-top"><span class="h-star num">★ ${fmt(m.stars, 2)}</span>${/^https:\/\//.test(m.file || '') ? `<span class="h-dl" role="button" tabindex="0" aria-label="Download" data-file="${esc(m.file)}" data-tip="<b>Download</b><small>Saves the map file</small>"><svg class="ico" aria-hidden="true"><use href="#i-dl"/></svg></span>` : ''}</span>${m.typeLabel ? `<span class="h-star" title="Map type, worked out by Reimagined">${esc(m.typeLabel)}${m.quantum ? ' · Quantum' : ''}</span>` : ''}</span></span>
  ${flag || m.explicit ? `<span class="v-mflags">${flag ? `<span class="h-diff" style="--c:${sc}">${sl}</span>` : ''}${m.explicit ? '<span class="h-diff" style="--c:var(--bad)">Explicit</span>' : ''}</span>` : ''}
  <span class="plate"><b title="${esc(m.title)}">${esc(m.title)}</b><small><span>by ${m.mapperId ? `<span data-link="/player/${esc(m.mapperId)}">${esc(m.mapper || 'Unknown')}</span>` : esc(m.mapper || 'Unknown')}</span><span class="num">${mmss(m.length)}</span>${m.note ? `<span class="num" data-tip="${m.noteTip || ''}">${esc(m.note)}</span>` : `<span class="num">${fmt(m.plays)} plays</span>`}</small></span></a>`; };

// Page numbers under a list. range ({perPage, total, noun}) names the rows shown instead of the page, as the
// leaderboard, maps, clans and skins do: "51–100 of 1,234 maps". A … between numbers opens a field for any page
// (core/shell.js pageJump).
const pager = (p, pages, range) => {
  if (pages <= 1) return '';
  const nums = [...new Set([1, 2, p - 1, p, p + 1, pages - 1, pages])].filter(n => n >= 1 && n <= pages).sort((a, b) => a - b);
  const shown = range
    ? `${fmt((p - 1) * range.perPage + 1)}–${fmt(Math.min(p * range.perPage, range.total))} of ${fmt(range.total)}${range.noun ? ` ${esc(range.noun)}` : ''}`
    : `Page ${fmt(p)} of ${fmt(pages)}`;
  return `<div class="pager"><span class="num">${shown}</span><div class="pages">
    <button type="button" data-page="${p - 1}" ${p === 1 ? 'disabled' : ''} aria-label="Previous page">‹</button>
    ${nums.map((n, i) => `${i && n - nums[i - 1] > 1 ? `<button type="button" class="pg-gap" data-pgap="${pages}" aria-label="Choose a page" data-tip="Choose a page">…</button>` : ''}<button type="button" data-page="${n}" ${n === p ? 'aria-current="page"' : ''}>${fmt(n)}</button>`).join('')}
    <button type="button" data-page="${p + 1}" ${p === pages ? 'disabled' : ''} aria-label="Next page">›</button></div></div>`;
};
// A star level's colour in the difficulty spread (green for easy maps, through yellow and red, to purple).
const starC = n => (n <= 3 ? '#22c55e' : n <= 5 ? '#eab308' : n <= 7 ? '#ef4444' : n <= 9 ? '#e11d48' : '#c084fc');
function spreadHtml(counts, big = false) {
  const top = Math.max(1, ...counts), last = Math.max(14, counts.reduce((m, c, i) => (c ? i + 1 : m), 0));
  return `<span class="c-spread ${big ? 'big' : ''}" aria-label="Maps by star rating">${Array.from({length: last}, (_, i) => `<span data-tip="<b>★ ${i + 1}–${i + 2}</b><small>${fmt(counts[i] || 0)} ${counts[i] === 1 ? 'map' : 'maps'}</small>"><i style="height:${((counts[i] || 0) / top) * 100}%;--c:${starC(i + 1)}"></i><em>${i + 1}</em></span>`).join('')}</span>`;
}
const hoursMin = ms => { const m = Math.round((ms || 0) / 60000); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`; };
// Pictures that no longer load (old Discord links in entries) are left out, as if they were not there.
const dropBroken = (R, sig) => R.addEventListener('error', e => { if (e.target?.tagName === 'IMG' && e.target.closest('.md')) e.target.remove(); }, {capture: true, ...sig});
const avgStars = counts => { const n = counts.reduce((s, c) => s + c, 0); return n ? counts.reduce((s, c, i) => s + c * (i + 1), 0) / n : 0; };

// morph(el, html): brings el's content in line with html in place. Elements that stay keep
// their identity, so pictures do not load again, entrance animations do not play again,
// and focus, typed text and scroll positions stay. Classes that scripts add later
// (reveal, entrance, docking) are kept once an element has them.
const KEEP_CLASSES = ['in', 'enter', 'anim', 'docked', 'settled'];
const sameNode = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && (a.nodeType !== 1 || (a.id || '') === (b.id || ''));
function morphChildren(from, to) {
  let a = from.firstChild, b = to.firstChild;
  while (b) {
    const nb = b.nextSibling;
    if (!a) from.appendChild(b);
    else if (sameNode(a, b)) { morphNode(a, b); a = a.nextSibling; }
    else { const na = a.nextSibling; from.replaceChild(b, a); a = na; }
    b = nb;
  }
  while (a) { const na = a.nextSibling; from.removeChild(a); a = na; }
}
function morphNode(a, b) {
  if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
  // A part that draws and moves itself (data-keep: a key of what it shows) is left as it is while that key stays.
  if (a.dataset?.keep && a.dataset.keep === b.getAttribute('data-keep')) return;
  for (const {name, value} of [...b.attributes]) {
    let v = value;
    if (name === 'class') { const kept = KEEP_CLASSES.filter(c => a.classList.contains(c) && !b.classList.contains(c)); if (kept.length) v = `${value} ${kept.join(' ')}`; }
    if (a.getAttribute(name) !== v) a.setAttribute(name, v);
  }
  for (const {name} of [...a.attributes]) {
    if (b.hasAttribute(name) || name === 'open') continue;
    if (name === 'class') { const kept = KEEP_CLASSES.filter(c => a.classList.contains(c)); if (kept.length) { a.setAttribute('class', kept.join(' ')); continue; } }
    a.removeAttribute(name);
  }
  const focused = a.getRootNode().activeElement === a;
  if (a.nodeName === 'INPUT') {
    if (!focused && a.value !== (b.getAttribute('value') ?? '')) a.value = b.getAttribute('value') ?? '';
    a.checked = b.hasAttribute('checked');
    return;
  }
  if (a.nodeName === 'TEXTAREA') { if (!focused) a.value = b.textContent; return; }
  morphChildren(a, b);
}
function morph(el, html) {
  if (!el) return;
  const t = document.createElement('template');
  t.innerHTML = html;
  morphChildren(el, t.content);
}
// The same for one element and its own markup (what outerHTML = … would replace).
morph.outer = (el, html) => {
  if (!el) return;
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  const n = t.content.firstElementChild;
  if (n && t.content.childNodes.length === 1 && sameNode(el, n)) morphNode(el, n); else el.replaceWith(t.content);
};


/* ── Add to collection, and several maps at once ── */
// The signed-in player's collections in the shell's dialog, as Rhythia's own picker lists them; picking one adds
// the maps to it one by one (Rhythia has no request for several), then says what happened: added, already in it
// (Rhythia's own refusal) or not added and why. maps: [{id, title}]. Map pages give one map, Select up to SEL_MAX.
function pickCollection(R, sig, {maps, say, done}) {
  const dlg = R.getElementById('cmp'), ac = new AbortController(), on = {signal: ac.signal};
  sig?.signal?.addEventListener('abort', () => ac.abort());
  const P = {list: null, err: '', busy: '', step: ''};
  const close = '<button class="iconbtn" type="button" data-close aria-label="Close"><svg class="ico" aria-hidden="true"><use href="#i-x"/></svg></button>';
  const what = maps.length === 1 ? esc(maps[0].title) : `${fmt(maps.length)} maps`;
  const html = () => {
    const list = P.list;
    const body = P.err ? `<p class="cap">${esc(P.err)}</p>` : !list ? '<div class="skeleton" style="height:120px;border-radius:5px"></div>'
      : !list.length ? '<div class="empty"><b>You have no collections yet</b>Make one on your collections page, then add maps to it.</div>'
      : `<div class="v-colls">${list.map(x => `<button type="button" class="v-coll" data-coll="${esc(x.id)}" ${P.busy ? 'disabled' : ''}><b>${esc(x.title)}</b><span class="cap num">${P.busy === String(x.id) ? esc(P.step || 'Adding…') : `${fmt(x.maps)} ${x.maps === 1 ? 'map' : 'maps'}`}</span></button>`).join('')}</div>`;
    return `<div class="cmp-head"><h2 id="cmp-title">Add to collection</h2>${close}</div><div class="cmp-body"><p class="cap v-collmap">${what}</p>${body}<p class="v-collnew"><a href="/collections/own" data-close>Your collections</a></p></div>`;
  };
  const redraw = () => { if (dlg.open) morph(dlg, html()); };
  async function add(cid) {
    const x = P.list?.find(c => String(c.id) === cid);
    if (!x || P.busy) return;
    P.busy = cid; redraw();
    const r = await Data().addMapsToCollection(cid, maps.map(m => m.id), (n, total) => { P.step = total > 1 ? `Adding ${fmt(n)} of ${fmt(total)}…` : 'Adding…'; redraw(); });
    P.busy = ''; P.step = '';
    if (dlg.open) dlg.close();
    say(addedText(r, x.title, maps));
    if (r.added) done?.(r);
  }
  dlg.addEventListener('click', e => {
    const co = e.target.closest('[data-coll]');
    if (co && !co.disabled) { add(co.dataset.coll); return; }
    if (e.target.closest('[data-close]') && !P.busy) dlg.close();
  }, on);
  dlg.addEventListener('cancel', e => { if (P.busy) e.preventDefault(); }, on);
  dlg.addEventListener('close', () => { ac.abort(); dlg.classList.remove('v-colldlg'); }, on);
  dlg.setAttribute('aria-labelledby', 'cmp-title'); dlg.classList.add('v-colldlg');
  dlg.innerHTML = html(); dlg.showModal();
  Data().ownCollections(ac.signal).then(list => { P.list = list; redraw(); }, err => { P.err = `Your collections did not load (${err.message}).`; redraw(); });
}
// What adding did, in one line: "Added 5 to Streams · 2 already in it · 1 not added (reason)".
function addedText(r, title, maps) {
  const one = maps.length === 1, why = r.failed[0]?.reason;
  if (one) return r.added ? `Added to ${title}.` : r.already ? `Already in ${title}.` : `Could not add it (${why || 'Rhythia did not answer'}).`;
  const parts = [r.added ? `Added ${fmt(r.added)} to ${title}` : `Nothing new in ${title}`];
  if (r.already) parts.push(`${fmt(r.already)} already in it`);
  if (r.failed.length) parts.push(`${fmt(r.failed.length)} not added${why ? ` (${why})` : ''}`);
  return parts.join(' · ') + '.';
}

// Several maps of a list (Maps, a collection) at once: Select turns it on, a click on a map card then picks it
// instead of opening it, and a bar at the bottom adds the picked maps to a collection or saves them in one .zip.
// The cards stay as the page draws them; the picked look is a class set after each draw. mapsOf() gives the
// maps the page knows ({id, title, file}). At most SEL_MAX maps, so one choice never sends more requests.
const SEL_MAX = 100;
function selector(R, sig, {say, mapsOf, zipName = 'maps'}) {
  const S = {on: false, picked: new Map(), saving: ''};
  const root = () => R.querySelector('.exo') || R.firstElementChild;
  const idOf = a => (/^\/maps\/(\d+)$/.exec(a.getAttribute('href') || '') || [])[1];
  const button = () => `<button class="btn v-selb" type="button" data-sel-toggle aria-pressed="${S.on}" data-tip="<b>${S.on ? 'Done' : 'Select maps'}</b><small>${S.on ? 'Back to opening maps' : `Pick up to ${SEL_MAX} maps to add to a collection or save in one .zip`}</small>">${S.on ? 'Done' : 'Select'}</button>`;
  const barHtml = () => `<span class="num"><b>${fmt(S.picked.size)}</b> ${S.picked.size === 1 ? 'map' : 'maps'} picked</span>
    <button class="btn" type="button" data-sel-add ${S.picked.size && !S.saving ? '' : 'disabled'}>Add to collection</button>
    <button class="btn" type="button" data-sel-zip ${S.picked.size && !S.saving ? '' : 'disabled'}>${S.saving ? esc(S.saving) : 'Download as ZIP'}</button>
    <button class="btn" type="button" data-sel-clear ${S.picked.size && !S.saving ? '' : 'disabled'}>Clear</button>`;
  function paint() {
    const r = root(); if (!r) return;
    r.classList.toggle('selecting', S.on);
    for (const a of r.querySelectorAll('a.h-map')) {
      const id = idOf(a);
      a.classList.toggle('picked', S.on && Boolean(id) && S.picked.has(id));
      if (S.on) a.setAttribute('aria-pressed', String(S.picked.has(id))); else a.removeAttribute('aria-pressed');
    }
    for (const b of R.querySelectorAll('[data-sel-toggle]')) if (b.getAttribute('aria-pressed') !== String(S.on)) morph.outer(b, button());
    let bar = r.querySelector(':scope > .v-selbar');
    if (!S.on) { bar?.remove(); return; }
    if (!bar) { bar = document.createElement('div'); bar.className = 'v-selbar panel'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Picked maps'); r.appendChild(bar); }
    const h = barHtml(); if (bar._h !== h) { bar.innerHTML = h; bar._h = h; }
  }
  let frame = 0;
  const later = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(paint); };
  const watch = new MutationObserver(muts => { if (S.on && muts.some(m => !m.target.closest?.('.v-selbar'))) later(); });
  // A page drawn again in place (morph) takes the picked classes off its cards, so class changes count too.
  watch.observe(R, {childList: true, subtree: true, attributes: true, attributeFilter: ['class']});
  sig?.signal?.addEventListener('abort', () => { watch.disconnect(); cancelAnimationFrame(frame); });
  async function zip() {
    const maps = [...S.picked.values()];
    S.saving = 'Getting the files…'; paint();
    try {
      const withFiles = await Data().mapFiles(maps, sig?.signal);
      const name = typeof zipName === 'function' ? zipName() : zipName;
      const r = await RhythiaX.CollectionZip.download({maps: withFiles.map(m => ({title: m.title, file: m.file || ''})), title: name, name, signal: sig?.signal,
        onStep: st => { if (st.phase === 'files') { S.saving = `Downloading ${fmt(st.done)} of ${fmt(st.total)}…`; paint(); } }});
      const f = r.failed.length;
      say(!r.saved ? 'No maps could be downloaded.' : `The .zip with ${fmt(r.saved)} ${r.saved === 1 ? 'map' : 'maps'} is in your downloads.${f ? ` ${fmt(f)} ${f === 1 ? 'map' : 'maps'} could not be downloaded.` : ''}`);
    } catch (err) {
      if (err?.name !== 'AbortError') say(`The download stopped: ${failure(err)}`);
    }
    S.saving = ''; paint();
  }
  R.addEventListener('click', e => {
    if (e.target.closest('[data-sel-toggle]')) { S.on = !S.on; if (!S.on) S.picked.clear(); paint(); return; }
    if (e.target.closest('[data-sel-clear]')) { S.picked.clear(); paint(); return; }
    if (e.target.closest('[data-sel-add]')) { if (S.picked.size) pickCollection(R, sig, {maps: [...S.picked.values()], say}); return; }
    if (e.target.closest('[data-sel-zip]')) { if (S.picked.size && !S.saving) zip(); return; }
    const a = S.on && e.target.closest('a.h-map');
    if (!a) return;
    const id = idOf(a);
    if (!id) return;
    e.preventDefault(); e.stopPropagation();
    if (S.picked.has(id)) S.picked.delete(id);
    else if (S.picked.size >= SEL_MAX) { say(`Up to ${SEL_MAX} maps at once.`); return; }
    else { const m = mapsOf().find(x => String(x.id) === id); S.picked.set(id, {id, title: m?.title || a.querySelector('.plate b')?.textContent || 'Untitled map', file: m?.file || ''}); }
    paint();
  }, {capture: true, ...sig});
  return {button, active: () => S.on};
}

const pages = RhythiaX.ExodusPages = RhythiaX.ExodusPages || {};
const styles = [];
const page = (name, view, css) => { pages[name] = view; if (css) styles.push(css); };

const selectCss = `
/* Add to collection's dialog (map page, Select) and Select's picked cards and bar. */
dialog.cmp.v-colldlg{width:min(480px,calc(100vw - 32px))}
.v-collmap{margin:0 0 12px}
.v-colls{display:flex;flex-direction:column;gap:6px;max-height:50vh;overflow:auto}
.v-coll{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border:0;border-radius:4px;text-align:left;background:var(--panel-2);box-shadow:inset 0 0 0 1px var(--line)}
.v-coll:hover:not(:disabled){box-shadow:inset 0 0 0 1px var(--accent)}
.v-coll b{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:650}
.v-collnew{margin:14px 0 0;font-size:13px}
.v-collnew a{color:var(--accent-2)}
.v-selb{margin-left:auto}
.v-selb[aria-pressed="true"]{box-shadow:inset 0 0 0 1px var(--accent)}
.selecting a.h-map::after{content:"";position:absolute;top:10px;left:10px;z-index:2;width:20px;height:20px;border-radius:3px;background:rgba(10,11,14,.6);box-shadow:inset 0 0 0 2px rgba(244,245,247,.85)}
.selecting a.h-map.picked{box-shadow:0 0 0 2px var(--accent)}
.selecting a.h-map.picked::after{background:var(--accent) center/14px no-repeat url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23fff' stroke-width='3.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12.5l4.5 4.5L19 7.5'/%3E%3C/svg%3E");box-shadow:none}
.selecting a.h-map .chips{padding-left:30px}
.selecting a.h-map .h-dl{display:none}
.selecting a.h-map [data-link]{pointer-events:none}
.v-selbar{position:fixed;left:50%;bottom:20px;z-index:40;display:flex;align-items:center;gap:10px;padding:10px 12px 10px 18px;transform:translateX(-50%);border-radius:5px;background:rgba(var(--glass),.92);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);box-shadow:inset 0 0 0 1px var(--line-2),0 16px 40px rgba(0,0,0,calc(.3 * var(--sh)));font-size:13.5px;white-space:nowrap}
.v-selbar > span{margin-right:6px;color:var(--text-2)}.v-selbar b{color:var(--text)}
@media (max-width:640px){.v-selbar{left:12px;right:12px;bottom:12px;transform:none;flex-wrap:wrap;white-space:normal}}
`;

const css = `
/* Shared by the list pages: the map tiles (home, maps, collections), the page head and switch (leaderboard,
   maps, clans, skins, collections, wiki, changelog), the dialogs and the side list (wiki, changelog). */
/* A small form or confirm in the shell's #cmp dialog (collections, clans) */
dialog.cmp.cd-dlg{width:min(480px,calc(100vw - 32px))}
.cd-body{display:flex;flex-direction:column;gap:16px}
.cd-body p{margin:0;line-height:1.6;color:var(--text-2)}
.cd-field{display:flex;flex-direction:column;gap:6px;font-size:13px;font-weight:650}
.cd-field input,.cd-field textarea{padding:10px 12px;border:0;border-radius:4px;font:inherit;font-weight:400;color:var(--text);background:var(--field);box-shadow:inset 0 0 0 1px var(--line-2)}
.cd-field textarea{resize:vertical;min-height:90px}
.cd-field input:focus,.cd-field textarea:focus{outline:2px solid var(--accent);outline-offset:0}
.cd-switch span{display:flex;flex-direction:column}
.cd-acts{display:flex;justify-content:flex-end;gap:8px}
.h-maps{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
.h-map{position:relative;display:block;aspect-ratio:4/3.2;border-radius:6px;overflow:hidden;background:var(--panel-2);isolation:isolate;box-shadow:inset 0 0 0 1px var(--line);content-visibility:auto;contain-intrinsic-size:auto 240px}
.h-map .art{position:absolute;inset:0;z-index:-1;background:center/cover;transition:transform .7s var(--ease)}
.h-map:hover .art{transform:scale(1.06)}
.h-map .chips{position:absolute;top:10px;left:10px;right:10px;display:flex;justify-content:space-between;gap:6px}
.h-diff,.h-star{display:inline-flex;align-items:center;height:24px;padding:0 9px;border-radius:2px;font-size:12px;font-weight:700;background:rgba(10,11,14,.84);color:#f4f5f7}
.h-diff{gap:7px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.14)}
.h-diff{padding-left:0;overflow:hidden}
.h-diff::before{content:"";flex:none;align-self:stretch;width:6px;background:var(--c)}
.h-map .h-right{display:flex;flex-direction:column;align-items:flex-end;gap:6px;min-width:0}
.h-diff,.h-star{white-space:nowrap}
.h-map .plate{position:absolute;left:8px;right:8px;bottom:8px;display:flex;flex-direction:column;gap:3px;padding:10px 12px;border-radius:4px;background:rgba(10,11,14,.8);color:#f4f5f7}
.h-map .plate b{font-size:14.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.h-map .plate small{display:flex;gap:10px;font-size:12px;color:#b8c0cc;white-space:nowrap}
.h-map .plate small span:first-child{min-width:0;overflow:hidden;text-overflow:ellipsis}
.h-map .h-top{display:flex;align-items:center;gap:6px}
.h-map .h-dl{display:grid;place-items:center;width:24px;height:24px;border-radius:2px;color:#f4f5f7;background:rgba(10,11,14,.84);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);cursor:pointer}
.h-map .h-dl:hover,.h-map .h-dl:focus-visible{background:var(--accent);color:#fff}
.h-map .h-dl .ico{width:14px;height:14px}
@media (max-width:1000px){.h-maps{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:560px){.h-maps{grid-template-columns:1fr}}
@keyframes hRise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.b-head{display:flex;align-items:flex-end;justify-content:space-between;gap:24px;flex-wrap:wrap;padding-top:48px}
.b-title{display:flex;align-items:center;gap:22px;min-width:0}
.b-mascot{width:96px;height:96px;object-fit:contain;flex:none}
.b-title h1{margin:4px 0 0;font-size:clamp(28px,3.4vw,40px);line-height:1.1;font-weight:800;letter-spacing:-.03em}
.b-title p{margin:8px 0 0;font-size:15px;color:var(--muted)}
.b-switch{display:inline-flex;align-items:center;gap:10px;margin-left:auto;font-weight:600;color:var(--text-2);cursor:pointer;user-select:none}
.b-switch input{position:absolute;opacity:0;pointer-events:none}
.b-switch i{position:relative;width:38px;height:22px;border-radius:4px;background:var(--panel-3);box-shadow:inset 0 0 0 1px var(--line-2);transition:background-color .2s}
.b-switch i::after{content:"";position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:2px;background:var(--text);transition:transform .25s var(--ease)}
.b-switch input:checked + i{background:var(--accent)}
.b-switch input:checked + i::after{transform:translateX(16px);background:#fff}
.b-switch input:focus-visible + i{outline:2px solid var(--accent);outline-offset:2px}
.b-page.enter .b-head{animation:exoEnter .6s var(--ease) both}
@media (max-width:900px){.b-switch{margin-left:0}}
@media (max-width:560px){.b-mascot{display:none}}
@media (prefers-reduced-motion:reduce){.b-page.enter *{animation:none!important}}
.cmp-head{flex:none}
.cmp-body{flex:1 1 auto;min-height:0;max-height:none;overscroll-behavior:contain}
.cmp-body .radar{justify-content:center}
.w-gt{display:block;margin:0 0 6px 10px;font-size:12.5px;font-weight:650;color:var(--muted)}
.w-toc{position:sticky;top:84px;display:flex;flex-direction:column;gap:2px;max-height:calc(100vh - 100px);overflow:auto}
.w-toc a{display:flex;align-items:center;gap:8px;padding:5px 10px;border-radius:3px;font-size:13px;color:var(--text-2)}
.w-toc a:hover{color:var(--text);background:var(--panel-2)}
/* A failed play's grade (the base sheet has no F) and a brown D, so D does not read as the red of F. */
.exo{--g-F:var(--bad);--g-D:#c2814d}
.exo[data-theme="white"]{--g-D:#9a5b2e}
.brand .re{animation-iteration-count:3}
.v-hero{position:relative;padding:56px 0 0;isolation:isolate;overflow:hidden}
.v-banner{position:absolute;inset:0 0 auto;height:340px;z-index:-1;background:center/cover;opacity:.32;filter:blur(18px) saturate(1.1);transform:scale(1.08);-webkit-mask:linear-gradient(#000 30%,transparent);mask:linear-gradient(#000 30%,transparent)}
.v-hero-in{display:flex;align-items:center;gap:32px;min-width:0}
.v-who{min-width:0;flex:1}
.v-who h1{margin:6px 0 0;font-size:clamp(26px,3.2vw,40px);line-height:1.12;font-weight:800;letter-spacing:-.03em;overflow-wrap:anywhere}
.v-who h1 a:hover{color:var(--accent-2)}
.v-by{display:flex;flex-wrap:wrap;align-items:center;gap:6px 16px;margin:12px 0 0;color:var(--text-2);font-size:14px}
.v-by a{font-weight:650;color:var(--text)}
.v-by a:hover{color:var(--accent-2)}
.v-player{display:inline-flex;align-items:center;gap:8px}
.v-av{display:inline-block;width:28px;height:28px;border-radius:50%;flex:none;background:var(--panel-3) center/cover}
.v-av.lg{width:48px;height:48px;border-radius:5px}
.v-chips{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:14px}
.v-hero.map .v-chips{margin:0}
/* Chips look like the outline buttons: the page text on a quiet plate, the colour only in a bar down the left edge. */
.v-chip{display:inline-flex;align-items:center;gap:8px;height:28px;padding:0 11px;border-radius:2px;font-size:12.5px;font-weight:600;color:var(--text);background:rgba(var(--glass),.55);box-shadow:inset 0 0 0 1px var(--rule-2)}
.v-chip,.v-tag{padding-left:0;overflow:hidden}
.v-chip::before,.v-tag::before{content:"";flex:none;align-self:stretch;width:6px;background:var(--c)}
.v-chip.plain{color:var(--text-2)}
.v-chip.plain{padding-left:11px}
.v-chip.plain::before{display:none}
.v-chip img{width:15px;height:15px;object-fit:contain}
[data-theme="white"] .v-chip img{filter:invert(1)}
.v-cover{width:150px;height:150px;flex:none;border-radius:6px;background:var(--panel-3) center/cover;box-shadow:0 0 0 1px var(--line-2),0 20px 50px rgba(0,0,0,calc(.35 * var(--sh)))}
.v-act{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px}
.v-atl{gap:7px}
.v-atl-mark{width:9px;height:9px;flex:none;fill:currentColor;color:var(--accent)}
.v-atl.in{cursor:default;color:var(--good)}
.v-atl.in .v-atl-mark{color:var(--good)}
.v-atl-new{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.v-atl-new>input{flex:1;min-width:0;height:38px;padding:0 12px;border:0;border-radius:4px;background:var(--field);box-shadow:inset 0 0 0 1px var(--line-2);color:var(--text);font:inherit;outline:none}
.v-atl-new>input:focus{box-shadow:inset 0 0 0 1px var(--accent)}
.v-atl-game{flex-basis:100%;margin:4px 0 0}
.v-vote{position:relative;display:inline-flex;align-items:stretch;height:38px;border-radius:4px;overflow:hidden;background:var(--panel-2)}
[data-variant="lines"] .v-vote{background:none;box-shadow:inset 0 0 0 1px var(--rule-2);border-radius:3px}
.v-vb{display:inline-flex;align-items:center;gap:7px;padding:0 13px 2px;border:0;background:none;color:var(--text-2);font:inherit;font-weight:600;cursor:pointer;transition:background-color .15s,color .15s}
.v-vb + .v-vb{box-shadow:inset 1px 0 0 var(--line)}
.v-vb:hover:not(:disabled){background:rgba(var(--ink),.06);color:var(--text)}
.v-vb[aria-pressed="true"].like{color:var(--good)}
.v-vb[aria-pressed="true"].dislike{color:var(--bad)}
.v-vb:disabled{cursor:default}
.v-th{width:16px;height:16px;flex:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
.v-vb.dislike .v-th{transform:rotate(180deg)}
.v-vb[aria-pressed="true"] .v-th{fill:color-mix(in srgb,currentColor 22%,transparent)}
.v-vbar{position:absolute;left:0;right:0;bottom:0;height:3px;background:rgba(var(--ink),.1)}
.v-vbar i{display:block;height:100%;background:var(--good);transition:width .3s var(--ease)}
.v-vpct{align-self:center;margin-left:2px}
.v-ring{position:relative;width:150px;height:150px;flex:none}
.v-ring svg{width:100%;height:100%;transform:rotate(-90deg)}
.v-ring circle{fill:none;stroke-width:9}
.v-ring .bg{stroke:var(--panel-3)}
.v-ring .fg{stroke:var(--g);stroke-linecap:round;transition:stroke-dashoffset 1.1s var(--ease)}
.v-ring > span{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center}
.v-ring b{font-size:44px;font-weight:850;line-height:1;color:var(--g);letter-spacing:-.03em}
.v-ring small{margin-top:4px;font-size:13px;color:var(--text-2);font-weight:650}
.v-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));margin-top:32px;border-top:var(--rule-w) solid var(--line);border-bottom:var(--rule-w) solid var(--line)}
.v-kpis > div{padding:16px 20px;border-left:var(--rule-w) solid var(--line)}
.v-kpis > div:first-child{border-left:0;padding-left:2px}
.v-kpis small{display:block;font-size:12.5px;font-weight:600;color:var(--muted)}
.v-kpis b{display:block;margin-top:4px;font-size:24px;font-weight:800;letter-spacing:-.02em}
.v-kpis b span{font-size:14px;font-weight:600;color:var(--muted)}
.v-kpis b.bad,.v-kpis b .bad,.v-row .bad{color:var(--bad)}
.v-kpis b .good{color:var(--good)}
.v-kpis .ks{display:block;margin-top:2px;font-size:12.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.v-kpis .ks a{font-weight:600;color:var(--text-2)}
.v-kpis .ks a:hover{color:var(--accent-2)}
.v-hero.enter .v-hero-in{animation:exoEnter .55s var(--ease) both}
.v-hero.enter .v-kpis{animation:exoEnter .55s var(--ease) .08s both}
.v-page.enter .v-sec{animation:exoEnter .55s var(--ease) both}
.v-page.enter .v-sec:nth-child(2){animation-delay:.06s}.v-page.enter .v-sec:nth-child(3){animation-delay:.12s}
.v-sec{margin-top:52px}
.v-sec .sec-head{margin-bottom:18px}
.v-sec h2{margin:0;font-size:20px;font-weight:750;letter-spacing:-.01em}
.v-more{font-weight:650;color:var(--accent-2);font-size:14px}
.v-more:hover{text-decoration:underline;text-underline-offset:3px}
.v-sk{padding-top:48px}
.v-dock{position:relative;display:grid;place-items:center;min-height:240px;aspect-ratio:16/9;border-radius:5px;background:var(--panel-2);box-shadow:inset 0 0 0 1px var(--line)}
.v-dock.docked{aspect-ratio:auto;min-height:0;background:none;box-shadow:none}
.v-dock.docked > .v-load{display:none}
.v-load{display:flex;flex-direction:column;align-items:center;gap:8px;width:min(440px,80%);text-align:center}
.v-load b{font-size:15px;font-weight:650}
.v-loadbar{display:block;width:100%;height:4px;margin-top:4px;border-radius:2px;background:rgba(var(--ink),.1);overflow:hidden}
.v-loadbar i{display:block;width:calc(var(--p,0) * 100%);height:100%;background:var(--accent-fill,var(--accent));transition:width .4s var(--ease)}
.v-load.err .v-loadbar,.v-load.err .cap{display:none}
.v-plays{display:flex;flex-direction:column;gap:14px}
.v-tags{display:flex;flex-wrap:wrap;gap:6px}
.v-tag{display:inline-flex;align-items:center;gap:8px;height:30px;padding:0 12px 0 0;border-radius:2px;font-size:13px;font-weight:600;color:var(--text);background:rgba(var(--glass),.55);box-shadow:inset 0 0 0 1px var(--rule-2)}
.k-jump{--c:#f59e0b}.k-stream{--c:#38bdf8}.k-tech{--c:#f472b6}.k-other{--c:#a78bfa}.k-quantum{--c:#34d399}.k-stamina{--c:#818cf8}
.v-pbar{display:flex;align-items:center;flex-wrap:wrap;gap:8px 14px;margin-top:14px}
.v-pbar[hidden]{display:none}
.v-pbar .pills{height:40px;padding:3px;align-items:stretch;flex-wrap:wrap}
.v-pbar .pills button{height:auto;padding:0 11px}
[data-theme="white"] .k-stamina{--c:#4f46e5}[data-theme="white"] .k-jump{--c:#d97706}[data-theme="white"] .k-stream{--c:#0284c7}[data-theme="white"] .k-tech{--c:#db2777}[data-theme="white"] .k-other{--c:#7c3aed}[data-theme="white"] .k-quantum{--c:#059669}
.v-share{display:flex;gap:3px;height:12px;border-radius:3px;overflow:hidden}
.v-share i{display:block;background:var(--c);min-width:3px}
.v-legend{display:flex;flex-wrap:wrap;gap:6px 18px;font-size:13px;font-weight:600;color:var(--text-2)}
.v-legend span{display:inline-flex;align-items:center;gap:7px}
.v-legend i{width:10px;height:10px;border-radius:2px;background:var(--c)}
/* The map's numbers: one quiet line of label and value pairs (the map page lists them in its side column). */
.v-facts{display:flex;flex-wrap:wrap;gap:6px 22px}
.v-facts > div{display:flex;align-items:baseline;gap:7px}
.v-facts small{font-size:13px;color:var(--muted)}
.v-facts b{font-size:15px;font-weight:750}
.v-zl{position:relative;margin-top:16px}
.v-zl svg{display:block;width:100%;height:60px}
.v-zl polygon{fill:var(--muted);opacity:.25}
.v-zr{position:relative;height:14px;margin-top:2px;border-radius:2px;background:var(--panel-2);overflow:hidden}
.v-zr button{position:absolute;top:0;bottom:0;padding:0;border:0;background:var(--c);opacity:.85;cursor:pointer;transition:opacity .15s}
.v-zr button:hover{opacity:1;outline:2px solid var(--text);outline-offset:-2px}
.v-zt{display:flex;justify-content:space-between;margin-top:4px;font-size:11.5px;color:var(--muted)}
.v-about > p{margin:0;max-width:80ch;line-height:1.65;color:var(--text-2)}
/* The description, drawn by core/markdown.js, as compact as Rhythia's: headings at text size, pictures and videos at most 192px high. */
.v-desc{max-width:80ch;font-size:inherit;line-height:1.65}
.v-desc.md p,.v-desc.md ul,.v-desc.md ol,.v-desc.md blockquote,.v-desc.md pre{margin:0 0 .6em}
.v-desc.md > :last-child{margin-bottom:0}
.v-desc.md h1,.v-desc.md h2,.v-desc.md h3,.v-desc.md h4{margin:.5em 0 .3em;font-size:1em;font-weight:700}
.v-desc.md img,.v-desc.md video{max-height:192px;width:auto;margin:8px 0}
.v-tagrow{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:12px}
/* The owner's tag editor (pages/map.js) */
.v-tagw{display:inline-flex;align-items:center;gap:2px}
.v-tagw button{display:grid;place-items:center;width:22px;height:22px;padding:0;border:0;border-radius:3px;background:none;color:var(--muted);cursor:pointer}
.v-tagw button:hover{background:rgba(var(--ink),.08);color:var(--text)}
.v-tagw svg{width:12px;height:12px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round}
.v-tagnew{border:0;font:inherit;cursor:pointer;color:var(--accent-2)}
/* Edit map: the map file and video, then deleting, each under a line. */
.em-more,.em-danger{display:flex;flex-direction:column;align-items:flex-start;gap:6px;padding-top:14px;border-top:var(--rule-w) solid var(--line)}
.em-more p,.em-danger p{margin:0}
.cd-body .b-switch{margin-left:0}
.cd-body .b-switch span{display:flex;flex-direction:column;line-height:1.3}
.cd-body .b-switch small,.cd-field small{font-size:11.5px;font-weight:500;color:var(--muted)}
.v-tagadd{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.v-tagadd input{width:170px;height:34px;padding:0 10px;border:0;border-radius:4px;background:var(--field);box-shadow:inset 0 0 0 1px var(--line-2);color:var(--text);font:inherit;outline:none}
.v-tagadd input:focus{box-shadow:inset 0 0 0 1px var(--accent)}
.v-tagadd input[aria-invalid="true"]{box-shadow:inset 0 0 0 1px var(--bad)}
.v-tagadd .btn{height:34px;padding:0 12px}
.v-about .v-tagerr{margin-top:8px;font-size:13px;color:var(--bad)}
.v-tagrow button:disabled,.v-tagadd input:disabled{opacity:.55;cursor:default}
/* Country picker (countryPicker) */
.b-cp{position:relative}
.b-cp-btn{display:flex;align-items:center;gap:10px;height:40px;min-width:220px;padding:0 12px;border:0;border-radius:4px;background:var(--field);box-shadow:inset 0 0 0 1px var(--line-2);color:var(--text);font:inherit;font-weight:600;text-align:left;cursor:pointer;transition:box-shadow .15s}
.b-cp-btn:hover,.b-cp.open .b-cp-btn{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--accent) 55%,transparent)}
.b-cp-btn span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.b-fl{width:22px;height:16px;flex:none;object-fit:cover;border-radius:2px;box-shadow:0 0 0 1px rgba(var(--ink),.08)}
.b-fl.code{display:grid;place-items:center;font-size:9.5px;font-weight:700;color:var(--muted);background:var(--panel-3)}
.b-globe,.b-chev,.b-check{width:18px;height:18px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.b-globe{width:20px;height:20px;color:var(--accent-2)}
.b-chev{color:var(--muted);transition:transform .2s var(--ease)}
.b-cp.open .b-chev{transform:rotate(180deg)}
.b-check{color:var(--accent-2);margin-left:auto}
.b-cp-pop{position:absolute;z-index:30;top:calc(100% + 6px);left:0;width:300px;padding:8px;border-radius:5px;background:var(--dialog);box-shadow:0 0 0 1px var(--line-2),0 18px 40px rgba(0,0,0,calc(.45 * var(--sh)));animation:exoEnter .2s var(--ease) both}
.b-cp-q{display:flex;align-items:center;gap:8px;height:38px;padding:0 10px}
.b-cp-q input{flex:1;min-width:0;border:0;background:none;color:var(--text);font:inherit;outline:none}
.b-cp-list{max-height:340px;overflow:auto;margin-top:6px;padding-right:2px;scrollbar-width:thin}
.b-cp-sec{padding:10px 10px 4px;font-size:12.5px;font-weight:600;color:var(--muted)}
.b-cp-item{display:flex;align-items:center;gap:10px;width:100%;height:36px;padding:0 10px;border:0;border-radius:3px;background:none;color:var(--text-2);font:inherit;font-weight:550;text-align:left;cursor:pointer}
.b-cp-item span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.b-cp-item:hover,.b-cp-item.on{background:rgba(var(--ink),.06);color:var(--text)}
.b-cp-item[aria-selected="true"]{color:var(--text);font-weight:650}
.b-cp-none{margin:14px 10px}
.v-bctl{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
/* A section keeps its own layer after its entrance, so one with an open picker or menu goes above the sections after it. */
.v-sec:has(.b-cp.open),.v-sec:has(.mn.open){position:relative;z-index:20}
.mn{position:relative;flex:none}
.mn-btn{width:100%;justify-content:space-between;gap:10px;border:0;color:var(--text);font:inherit;font-weight:550;text-align:left;cursor:pointer;white-space:nowrap}
.mn-btn span{min-width:0;overflow:hidden;text-overflow:ellipsis}
.mn-btn:hover,.mn.open .mn-btn{box-shadow:inset 0 0 0 1px var(--line-2)}
.mn-btn:focus-visible{outline:none;box-shadow:inset 0 0 0 1px var(--accent)}
.mn-btn .b-chev{width:15px;height:15px;stroke-width:2.4}
.mn.open .b-chev{transform:rotate(180deg)}
.mn-pop{position:absolute;z-index:30;top:calc(100% + 6px);left:0;min-width:100%;width:max-content;max-width:min(340px,calc(100vw - 24px));max-height:min(380px,60vh);overflow:auto;padding:6px;border-radius:5px;background:var(--dialog);box-shadow:0 0 0 1px var(--line-2),0 18px 40px rgba(0,0,0,calc(.45 * var(--sh)));scrollbar-width:thin;animation:exoEnter .18s var(--ease) both}
.mn-pop.right{left:auto;right:0}
.mn-sec{padding:9px 10px 4px;font-size:12.5px;font-weight:600;color:var(--muted)}
.mn-sec:first-child{padding-top:4px}
.mn-opt{display:flex;align-items:center;gap:12px;width:100%;min-height:34px;padding:6px 10px;border:0;border-radius:3px;background:none;color:var(--text-2);font:inherit;font-size:13.5px;text-align:left;cursor:pointer}
.mn-opt:hover,.mn-opt.on{background:rgba(var(--ink),.06);color:var(--text)}
.mn-opt[aria-selected="true"]{color:var(--text)}
.mn-opt[aria-selected="true"] b{font-weight:650}
.mn-l{display:flex;flex-direction:column;gap:2px;flex:1;min-width:0}
.mn-l b{font-weight:550;white-space:nowrap}
.mn-l small{font-size:12px;line-height:1.35;color:var(--muted);white-space:normal;max-width:260px}
.mn-n{font-size:12.5px;color:var(--muted);font-variant-numeric:tabular-nums}
.mn-opt.zero{opacity:.55}
.mn-ck{width:18px;flex:none}
.mn-opt .b-check{margin-left:0}
.tools .mn{width:220px}
.clash-tools .mn{width:200px}
.clash-tools .mn .mn-btn{flex:none;min-width:0}
@media (max-width:760px){.tools .mn{width:auto;min-width:0}.tools .mn-btn{font-size:13px;padding:0 8px 0 11px}.tools .mn.sort{grid-row:2;grid-column:2/-1;width:100%}}
.v-bctl .b-cp-btn{min-width:180px;height:36px}
.v-bctl .b-cp-pop{left:auto;right:0}
.v-top{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px;margin-bottom:14px}
.v-trophy{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:6px 14px;padding:14px 18px;border-radius:6px;background:linear-gradient(100deg,rgba(234,179,8,.14),rgba(234,179,8,.03) 60%);box-shadow:inset 0 0 0 1px rgba(234,179,8,.35)}
.v-trophy > small{grid-column:1/-1;font-size:12.5px;font-weight:650;color:#eab308}
.v-trophy b{display:block;font-size:16px;font-weight:750}
.v-trophy > span{font-size:18px;font-weight:800}
.v-trophy:hover b{color:var(--accent-2)}
[data-theme="white"] .v-trophy > small{color:#a16207}
.v-mine{display:flex;flex-direction:column;gap:4px;padding:12px 14px;border-radius:6px;background:var(--panel);box-shadow:inset 0 0 0 1px var(--line)}
.v-mine > small{font-size:12px;font-weight:650;color:var(--muted)}
.v-table{padding:6px 10px;transition:opacity .2s}
.v-table.busy{opacity:.6;transition:opacity .2s .35s}
[data-variant="lines"] .v-table{padding:0}
.v-cols,.v-row{display:grid;grid-template-columns:44px minmax(0,1fr) 84px 84px 64px 150px 110px;align-items:center;gap:12px}
.v-cols{padding:10px 12px;font-size:12px;font-weight:600;color:var(--muted);border-bottom:var(--rule-w) solid var(--line)}
.v-row{position:relative;padding:9px 12px;border-radius:4px;transition:background-color .15s}
.v-row + .v-row{box-shadow:0 -1px 0 var(--line)}
.v-row:hover{background:rgba(var(--ink),.045)}
.v-row.me{background:var(--accent-soft)}
.v-row .pos{font-weight:750;color:var(--muted);text-align:center}
/* The first three places, in every list of players or clans. */
.exo .pos.p1{color:#e2b43a}.exo .pos.p2{color:#b6c0cd}.exo .pos.p3{color:#d08a5c}
.exo[data-theme="white"] .pos.p1{color:#b7791f}.exo[data-theme="white"] .pos.p2{color:#64748b}.exo[data-theme="white"] .pos.p3{color:#b45309}
.v-row .who{display:flex;align-items:center;gap:9px;min-width:0}
.v-row .who b{font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* A place inside a row link with a page of its own (core/shell.js opens it). */
[data-link]{cursor:pointer}
[data-link]:not(img):hover{text-decoration:underline;text-underline-offset:2px}
img[data-link]:hover{opacity:.75}
.v-row .tag{flex:none;padding:1px 6px;border-radius:2px;font-size:11px;font-weight:700;color:var(--muted);box-shadow:inset 0 0 0 1px var(--line-2)}
.v-row .rp{font-weight:750}
.v-row small{font-size:11px;color:var(--muted);font-weight:600}
.v-row .at{font-size:12.5px;color:var(--muted);text-align:right}
.v-row .mods{justify-self:start}
/* Every speed on the own score page: folded under its heading. */
.v-spd > summary{display:flex;align-items:baseline;flex-wrap:wrap;gap:6px 14px;list-style:none;cursor:pointer}
.v-spd > summary::-webkit-details-marker{display:none}
.v-spd > summary h2::after{content:"";display:inline-block;width:7px;height:7px;margin-left:12px;border-right:2px solid var(--muted);border-bottom:2px solid var(--muted);transform:translateY(-4px) rotate(45deg);transition:transform .2s var(--ease)}
.v-spd[open] > summary h2::after{transform:translateY(0) rotate(-135deg)}
.v-spd[open] > summary{margin-bottom:18px}
.v-spd .v-cols,.v-spd .v-row{grid-template-columns:64px minmax(0,1fr) 150px 84px 64px 64px}
.v-spd .v-cols span:nth-child(n+4),.v-spd .v-row > :nth-child(n+4){text-align:right}
.v-spd .v-row.out{color:var(--muted)}
.v-spd .v-row .dim{color:var(--muted)}
.v-spd .v-row .gain{color:var(--good);font-weight:700}
.v-hw{font-size:13px;font-weight:600;color:var(--text-2)}
.v-hw.up{color:var(--good)}.v-hw.mid{color:var(--text)}.v-hw.even{color:var(--muted)}
.v-chance{display:grid;grid-template-columns:minmax(0,1fr) 34px;align-items:center;gap:8px;text-align:right}
.v-chance > i{height:4px;border-radius:2px;background:rgba(var(--ink),.1);overflow:hidden}
.v-chance > i > i{display:block;height:100%;background:var(--accent-fill,var(--accent))}
/* Rhythia's mod art carries its own frame, so the icons sit bare: no pill, no tint, no dividers around them. */
.mods{gap:4px;align-items:center;border-radius:0;background:none;overflow:visible}
.mc{padding:0}
.mc + .mc{box-shadow:none}
.spdc:has(img){background:none;padding:0}
.spdc:not(:has(img)){align-self:stretch;padding:0 7px;border-radius:3px}
.v-flag{width:20px;border-radius:2px;flex:none}
.v-gap{padding:2px 12px;color:var(--muted)}
.v-mine .v-row{grid-template-columns:44px minmax(0,1fr) 84px 84px;padding:6px 4px}
.v-mine .v-row > .mi,.v-mine .v-row > .mods,.v-mine .v-row > .at{display:none}
.v-moreb{display:flex;justify-content:center;margin-top:14px}
.v-form{display:flex;flex-direction:column;gap:10px;margin-bottom:18px}
.v-form textarea{width:100%;min-height:90px;padding:12px 14px;border:0;border-radius:5px;background:var(--field);box-shadow:inset 0 0 0 1px var(--line-2);color:var(--text);font:inherit;resize:vertical;outline:none}
.v-form textarea:focus{box-shadow:inset 0 0 0 1px var(--accent)}
.v-form > div{display:flex;align-items:center;justify-content:space-between;gap:12px}
.v-form.out{flex-direction:row;align-items:center;justify-content:space-between;padding:14px 16px;border-radius:5px;background:var(--panel)}
.v-coms{display:flex;flex-direction:column;gap:10px}
.v-com{display:grid;grid-template-columns:auto minmax(0,1fr);gap:12px;padding:14px 16px;border-radius:5px;background:var(--panel);box-shadow:inset 0 0 0 1px var(--line)}
.v-com .v-av{width:36px;height:36px}
.v-com header{display:flex;align-items:baseline;gap:10px}
.v-com header b{font-weight:700}
.v-com header a:hover b{color:var(--accent-2)}
.v-com p{margin:4px 0 0;line-height:1.55;color:var(--text-2);overflow-wrap:anywhere}
[data-variant="lines"] .v-com{background:none;box-shadow:none;border-radius:0;border-top:var(--rule-w) solid var(--rule);padding:14px 0}
.v-com.reply{margin-left:48px}
.v-com.reply .v-av{width:28px;height:28px}
[data-variant="lines"] .v-com.reply{border-top:0;border-left:2px solid var(--rule);padding:10px 0 10px 14px}
.v-com-act{margin-left:auto;font-size:13px}
.v-com .v-form{margin:12px 0 0}
.v-com .v-form textarea{min-height:64px}
.v-form-acts{display:flex;gap:8px}
.v-count.over{color:var(--bad)}
@media (max-width:640px){.v-com.reply{margin-left:20px}}
/* On its own row (the title too long beside it) the buttons stay at the right end, as beside the title. */
.v-maps-links{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;margin-left:auto}
.v-mbar{display:flex;flex-direction:column;gap:12px;margin-top:32px;padding-top:16px;padding-bottom:16px;position:relative}
.v-mbar::before,.v-mbar::after{content:"";position:absolute;left:24px;right:24px;height:var(--rule-w);background:var(--line)}
.v-mbar::before{top:0}.v-mbar::after{bottom:0}
.v-mrow{display:flex;flex-wrap:wrap;align-items:center;gap:10px 18px}
.v-mq{flex:1 1 280px;height:42px}
.v-mq input,.v-adv input,.v-pform input{flex:1;min-width:0;border:0;background:none;color:var(--text);font:inherit;outline:none}
.v-adv .field{flex:1 1 160px;height:40px}
/* Each field takes its flex size, not the width a browser gives an input by default */
.v-adv input{width:0}
.v-adv input[type=number]{-moz-appearance:textfield}
.v-adv input::-webkit-inner-spin-button,.v-adv input::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
.v-adv .v-stars{flex:0 1 140px;gap:8px}
.v-adv .v-stars .cap{flex:none}
.v-adv .v-len{flex-basis:180px}
@media (max-width:640px){.v-adv .v-stars{flex-grow:1}}
/* Filter presets (Maps): the filters in use and the saved ones, as sections like the account window's */
dialog.cmp.v-pdlg{width:min(540px,calc(100vw - 32px))}
.v-psec + .v-psec{position:relative;margin-top:22px;padding-top:16px}
.v-psec + .v-psec::before{content:"";position:absolute;left:0;right:0;top:0;height:2px;background:var(--line-2)}
.exo[data-variant="float"] .v-psec{padding:16px;border-radius:5px;background:rgba(var(--ink),.03);box-shadow:inset 0 0 0 1px var(--line)}
.exo[data-variant="float"] .v-psec + .v-psec{margin-top:14px}
.exo[data-variant="float"] .v-psec + .v-psec::before{display:none}
.v-psec h3{margin:0 0 10px;font-size:13px;font-weight:650;color:var(--muted)}
.v-pchips{display:flex;flex-wrap:wrap;gap:5px;min-width:0;max-width:100%}
.v-pchip{max-width:100%;height:22px;padding:0 8px;overflow:hidden;border-radius:3px;font-size:12px;font-weight:600;line-height:22px;white-space:nowrap;text-overflow:ellipsis;color:var(--text-2);background:rgba(var(--ink),.06)}
.v-pchip i{margin-right:5px;font-style:normal;font-weight:500;color:var(--muted)}
.v-pform{display:flex;gap:8px;margin-top:14px}
.v-pform .field{flex:1;min-width:0;height:40px}
.v-perr{margin:10px 0 0;font-size:13px;color:var(--bad)}
.v-pnone{margin:0;font-size:13px;color:var(--muted)}
.v-plist{max-height:46vh;overflow-y:auto;margin:-6px 0;scrollbar-width:thin}
.v-prow{display:flex;align-items:center;gap:6px;padding:6px 0}
.v-prow + .v-prow{border-top:var(--rule-w) solid var(--line)}
.v-papply{flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:7px;margin-left:-8px;padding:8px;border:0;border-radius:4px;text-align:left;color:var(--text);background:none;cursor:pointer}
.v-papply:hover{background:rgba(var(--ink),.05)}
.v-papply:hover .v-pname b{color:var(--accent-2)}
.v-pname{display:flex;align-items:center;gap:8px;max-width:100%}
.v-pname b{overflow:hidden;font-size:14px;font-weight:650;white-space:nowrap;text-overflow:ellipsis}
.v-pon{flex:none;height:20px;padding:0 7px;border-radius:3px;font-size:11px;font-weight:700;line-height:20px;color:var(--accent-2);background:var(--accent-soft)}
.v-pacts{flex:none;display:flex;gap:2px}
.v-pact{height:30px;padding:0 10px;border:0;border-radius:4px;font:inherit;font-size:13px;font-weight:600;color:var(--muted);background:none;cursor:pointer}
.v-pact:hover{color:var(--text);background:rgba(var(--ink),.07)}
.v-pact.v-pdel:hover{color:var(--bad);background:color-mix(in srgb,var(--bad) 12%,transparent)}
@media (max-width:640px){.v-prow{flex-wrap:wrap}.v-papply{flex-basis:100%}.v-pacts{margin:-6px 0 4px -10px}}
.v-advn{display:inline-grid;place-items:center;min-width:18px;height:18px;margin-left:6px;padding:0 5px;border-radius:4px;font-size:11px;font-weight:750;background:var(--accent-soft);color:var(--accent-2)}
.v-mbar .b-switch{margin-left:0}
.v-mbar .b-switch span{display:flex;flex-direction:column;line-height:1.2}
.v-mbar .b-switch small{font-size:11.5px;font-weight:500;color:var(--muted)}
.v-mbar .pills{height:auto;min-height:40px;padding:3px;align-items:stretch;flex-wrap:wrap}
.v-mbar .pills button{height:auto;min-height:34px}
.v-mpills{align-items:stretch;column-gap:12px}
.v-mpills .btn{height:auto}
/* Each row of groups fills the bar, so every row ends on the same right edge as the search row above. */
.v-mpills > .pills{flex:1 1 auto}
.v-mpills > .pills button{flex:1 1 auto;justify-content:center}
/* The map list names each group of pills over it, from its label (Status, Map type, Quantum, Difficulty, Length, Sort). */
.v-caps{row-gap:10px}
.v-caps .pills{position:relative;margin-top:18px}
.v-caps .pills::before{content:attr(aria-label);position:absolute;bottom:100%;left:4px;margin-bottom:4px;font-size:11.5px;font-weight:600;color:var(--muted);white-space:nowrap;pointer-events:none}
.v-buckets button{flex-direction:column;gap:0;padding:4px 12px;line-height:1.15}
.v-buckets button b{font-size:13px}
.v-buckets button small{font-size:11px;font-weight:600;opacity:.8}
.v-dir{width:40px;padding:0}
.v-dir svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.v-advb[aria-expanded="true"]{box-shadow:inset 0 0 0 1px var(--accent)}
.v-mlist{margin-top:28px}
.v-mgrid{transition:opacity .2s}
/* Paged map lists (Rhythia: 50 a page, Reimagined Search: 30) fill whole rows in 5, 2 or 1 columns. */
.h-maps.v-mgrid{grid-template-columns:repeat(5,minmax(0,1fr))}
@media (max-width:1100px){.h-maps.v-mgrid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:560px){.h-maps.v-mgrid{grid-template-columns:1fr}}
.h-maps.v-mgrid.detailed{grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.v-mgrid.detailed .h-map{aspect-ratio:auto;height:184px;contain-intrinsic-size:auto 184px}
.v-mgrid.detailed .h-map .plate{padding:12px 14px;gap:5px}
.v-mgrid.detailed .h-map .plate b{font-size:17px;white-space:normal;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2}
.v-mgrid.detailed .h-map .plate small{font-size:13px;gap:14px}
@media (max-width:560px){.h-maps.v-mgrid.detailed{grid-template-columns:1fr}}
/* Grid / Detailed and Select sit together at the right end of the first row. */
.v-mlay{margin-left:auto}
.v-mlay + .v-selb{margin-left:0}
.v-mlay .ico{width:15px;height:15px}
.v-mgrid.busy{opacity:.6;transition:opacity .2s .35s}
.v-mgrid.anim .h-map{animation:hRise .5s var(--ease) both;animation-delay:calc(var(--i) * 25ms)}
.v-mflags{position:absolute;top:40px;left:10px;display:flex;gap:6px}
.v-mview{align-self:flex-start}
/* Three tabs on a phone: they share the width, so a tab that wraps fills its row instead of sitting alone. */
@media (max-width:640px){.v-mview{align-self:stretch;flex:1 1 100%}.v-mview button{flex:1 1 auto;justify-content:center}}
.v-sort button[aria-pressed="true"]{gap:5px;padding-right:9px}
.v-sarrow{width:14px;height:14px;flex:none;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;opacity:.85}
.v-tmapper{flex:0 1 220px;height:42px}
.v-tmapper input{flex:1;min-width:0;border:0;background:none;color:var(--text);font:inherit;outline:none}
.v-tnote{margin:0;padding:14px 18px;border-radius:5px;background:var(--panel);box-shadow:inset 0 0 0 1px var(--line);color:var(--text-2);font-size:13.5px;line-height:1.55}
.v-tnote p{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;margin:0}
.v-tnote summary{width:max-content;margin-top:4px;color:var(--muted);font-size:13px;cursor:pointer}
.v-tnote summary:hover{color:var(--text)}
.v-tnote p b{color:var(--text);font-size:14.5px;font-weight:700}
.v-tnote ul{margin:6px 0 0;padding-left:18px}
.v-tnote li::marker{color:var(--muted)}
.v-thidden{margin:0 0 14px;color:var(--muted);font-size:13px}
.v-matl{display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px;margin:0 0 14px;color:var(--muted);font-size:13px}
.v-matl>span{display:inline-flex;align-items:center;gap:7px}
.v-matl b{color:var(--text)}
.v-tneed{max-width:560px;margin:40px auto;display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center}
.v-tneed b{font-size:17px}
.v-tneed p{margin:0 0 6px;color:var(--muted);font-size:13.5px;line-height:1.55;text-wrap:balance}
.v-tneed .btn{color:var(--text);background:var(--panel-2);box-shadow:inset 0 0 0 1px var(--line-2)}
.v-notice{max-width:680px;margin:24px auto;padding:24px 26px;border-radius:6px;background:var(--panel);box-shadow:inset 0 0 0 1px rgba(251,191,36,.3)}
.v-notice h2{margin:0 0 12px;font-size:21px}
.v-notice p{margin:0 0 10px;color:var(--text-2);line-height:1.6}
.v-notice a{color:var(--accent-2);font-weight:650}
.v-notice .btn{margin-top:10px}
.v-owner{display:inline-flex;align-items:center;gap:6px;height:40px;padding:0 4px 0 14px;border-radius:4px;background:var(--accent-soft);color:var(--text-2);font-size:13.5px}
.v-owner b{color:var(--text)}
.v-owner .iconbtn{width:32px;height:32px}
.v-mbar .v-bgp{margin-left:auto}
@media (max-width:1000px){.v-cols,.v-row{grid-template-columns:40px minmax(0,1fr) 70px 76px 110px}.v-cols span:nth-child(5),.v-cols span:nth-child(7),.v-row .mi,.v-row .at{display:none}.v-spd .v-cols,.v-spd .v-row{grid-template-columns:56px minmax(0,1fr) 110px 56px 56px}.v-spd .v-cols .mi{display:none}.v-spd .v-cols span:nth-child(5){display:block}}
@media (max-width:640px){.v-spd .v-cols,.v-spd .v-row{grid-template-columns:48px minmax(0,1fr) 40px 44px 48px;gap:8px}.v-spd .v-chance{display:block}.v-spd .v-chance > i{display:none}.v-hero-in{flex-direction:column;align-items:flex-start;gap:20px}.v-ring,.v-cover{width:112px;height:112px}.v-ring b{font-size:34px}.v-kpis > div{padding:12px 14px}.v-kpis > div:nth-child(odd){border-left:0;padding-left:2px}.v-kpis{grid-template-columns:1fr 1fr}
  .v-cols,.v-row{grid-template-columns:32px minmax(0,1fr) 62px 70px;gap:8px}.v-cols span:nth-child(6),.v-row .mods,.v-row .tag,.v-row .v-flag{display:none}.v-spd .v-cols span:nth-child(6){display:block}.v-maps-links{width:100%}.v-mrow > *{max-width:100%}.v-buckets{width:100%}.v-buckets button{flex:1 1 auto}}
@media (prefers-reduced-motion:reduce){.v-hero.enter *,.v-page.enter *,.v-mgrid.anim .h-map{animation:none!important}}
`;

// The small Atlas mark on buttons that talk to the Atlas app (map and collection pages).
const ATLAS_MARK = '<svg class="v-atl-mark" viewBox="0 0 10 10" aria-hidden="true"><path d="M5 .8 9.2 5 5 9.2.8 5z"/></svg>';

return {failure, SITE, DISCORD, DISCORD_SVG, Data, ATLAS_MARK, esc, cssUrl, fillTip, fmt, pct, REDUCED, when, ago, fullDate, timeLeft, mmss, diff, status, grade, TITLES, titleIndex, titleOf, aboutLinks, withoutLinks, SOCIAL_HOSTS, socialLink, MODES, mods, modKeys, modName, speedChip, ico, flag, noticeOk, acceptNotice, countryName, countryPicker, menuSelect, av, accTxt, tips, toast, nativeEl, whenEl, shell, slot, playsHtml, playsNote, playsMissing, turnOnline, typeLead, NEAR_TOP, BASIC_TIP, PREVIEW_SPEEDS, REPLAY_SPEEDS, speedLabel, ask, accountState, COMMENT_MAX, COMMENT_LINES, cleanComment, commentLines, commentThread, row, slugify, rhythiaCode, plainText, mapTile, pager, spreadHtml, hoursMin, dropBroken, avgStars, morph, page, pickCollection, selector, get css() { return css + selectCss + styles.join(''); }};
})();
