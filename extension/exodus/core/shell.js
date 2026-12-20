// =============================================
// Reimagined for Rhythia — Exodus shell
// =============================================
// Runs at document_start. On the home page, the leaderboards, the maps, a map, a score, the skins, the clans, a clan, the collections, a collection, the wiki, the changelog,
// the support page, the titles, the credits, the ranking criteria, Team Ranked, /player/:id and /player/:id/scores, while the experimental switch is on,
// Exodus takes the page over: Rhythia's React root is hidden by CSS before it
// ever paints, and Exodus renders its own page in a shadow root that sits next
// to #root, outside React's tree, so Rhythia's re-renders cannot touch it.
// Leaving those pages hands the page straight back to Rhythia.

var RhythiaX = RhythiaX || {};

RhythiaX.Exodus = (function () {
  'use strict';

  const MIRROR_KEY = 'rhythiax_exodus';
  const LOOK_KEY = 'rhythiax_exodus_look';
  const PAGES_KEY = 'rhythiax_exodus_pages';
  // An own theme's page colour, so the first paint already has it.
  const PAGE_KEY = 'rhythiax_exodus_page';
  const ON_CLASS = 'rhythiax-exodus';
  const HOST_ID = 'rhythiax-exodus-root';
  const RETURN_ID = 'rhythiax-exodus-return';
  const THEMES = ['reimagined', 'dark', 'white'];
  const NAV = [['/leaderboards', 'Leaderboards'], ['/maps', 'Maps'], ['/skins', 'Skins'], ['/clans', 'Clans'], ['/collections', 'Collections'], ['/wiki', 'Wiki'], ['/changelog', 'Changelog']];
  const CHEVRON = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  const BARS = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
  const CACHE_MS = 120000;
  const html = document.documentElement;

  let enabled = false;
  let look = { theme: 'reimagined', style: 'lines', font: 'default', lines: 'medium' };
  // Popup settings Exodus follows (shared/settings/schema.js); pages read them from RhythiaX.ExodusPrefs.
  let pages = null;
  let prefsSeen = '';
  let nativeFor = '';
  let host = null;
  let root = null;
  let app = null;
  let shownFor = '';
  let loading = null;
  // Everything the page on screen still has running (its load, map art, a late history, a refresh); leaving
  // the page aborts it.
  let viewAc = null;
  // The profile on screen: the data it was drawn from and whether it was drawn for its owner.
  let drawn = null;
  // The companion beside the profile's avatar (companions/host.js), while a seasonal event runs. It stays through quiet
  // redraws of the same profile and goes with the profile.
  let pet = null;
  // Home's Christmas card (pages/home.js) comes and goes with the event too.
  RhythiaX.ExodusSeason.onChange(() => { companion(); if (shownFor === HOME) reshow(); });
  // Pages shown in this tab, capped like the data layer's memory: past 20 the oldest one goes.
  const cache = new Map();
  const remember = (key, value) => { cache.delete(key); cache.set(key, value); if (cache.size > 20) cache.delete(cache.keys().next().value); };

  // The switch and the look are mirrored in page storage so the first paint already knows them.
  try {
    enabled = localStorage.getItem(MIRROR_KEY) === '1';
    const [theme, style] = String(localStorage.getItem(LOOK_KEY) || '').split('|');
    look = { theme: THEMES.includes(theme) ? theme : 'reimagined', style: style === 'float' ? 'float' : 'lines', font: 'default', lines: 'medium' };
    const saved = localStorage.getItem(PAGES_KEY);
    if (saved !== null) pages = saved ? saved.split(',') : [];
  } catch (_) {}
  html.dataset.rhythiaxExodusTheme = look.theme;
  try { const page = localStorage.getItem(PAGE_KEY); if (/^#[0-9a-f]{6}$/.test(page || '')) html.style.setProperty('--rhythiax-exodus-page', page); } catch (_) {}

  // Text made safe for markup, the same in every Exodus view (core/kit.js).
  const esc = value => RhythiaX.ExodusKit.esc(value);
  // A complete url("…") token, safe inside a style attribute (core/kit.js).
  const cssUrl = x => RhythiaX.ExodusKit.cssUrl(x);
  // What Exodus shows at an address, and which "Pages Exodus takes over" entry it belongs to (core/routes.js).
  const { profileId, pageOf, HOME, BOARD, isBoard, viewKey, routeKey, pageGroup } = RhythiaX.ExodusRoutes;
  const shownKey = () => (/^\d+$/.test(shownFor) ? 'p' + shownFor : shownFor);
  const allowed = key => !pages || pages.includes(pageGroup(key));
  const active = () => enabled && Boolean(routeKey()) && allowed(routeKey()) && nativeFor !== location.pathname;

  // ─── Footer: the same places as Rhythia's own, on every Exodus page ──────
  const FOOT = [
    [['/leaderboards', 'Leaderboards'], ['/clans', 'Clans'], ['/maps', 'Maps'], ['/collections', 'Collections'], ['/skins', 'Skins']],
    [['/wiki', 'Wiki'], ['/maps/criteria', 'Ranking Criteria'], ['/maps/upload', 'Upload a Map'], ['/titles', 'Titles']],
    [['/tournaments', 'Tournaments'], ['/maps/teamranked', 'Team Ranked'], ['/hunt/2026', 'Badge Hunt 2026'], ['/changelog', 'Changelog'], ['/credits', 'Credits']],
    [['/rules', 'Rules & Punishments'], ['https://github.com/Capo-Games/dmca', 'DMCA / Copyright'], ['/privacy', 'Privacy Notice'], ['/terms', 'Terms of Service'], ['/payment-terms', 'Payment Terms'], ['/refund-terms', 'Refund Terms']],
  ];
  function footer() {
    const { SITE, DISCORD, DISCORD_SVG } = RhythiaX.ExodusKit;
    return `<footer class="h-footer"><div class="container">
      <div class="h-foot-brand"><img src="${SITE}/navlogo.png" alt="Rhythia" width="93" height="30"><p>Maintained by the Rhythia community.<br>Rhythia Steam is property of <a href="https://www.capo.games/" target="_blank" rel="noopener noreferrer">Capo Games</a>.</p>
        <div class="h-foot-btns"><a class="btn" href="${DISCORD}" target="_blank" rel="noopener noreferrer">${DISCORD_SVG}Join the Discord</a>
        <button class="btn" type="button" data-cookies>Cookie Settings</button></div></div>
      ${FOOT.map(col => `<nav class="h-foot-col">${col.map(([h, l]) => `<a href="${h}" ${h.startsWith('http') ? 'target="_blank" rel="noopener noreferrer"' : ''}>${l}</a>`).join('')}</nav>`).join('')}
    </div></footer>`;
  }

  // ─── Shell ──────────────────────
  function shellMarkup() {
    const A = RhythiaX.ExodusAssets;
    return `<style>${A.css}</style><style>${RhythiaX.ExodusApp.css}${RhythiaX.ExodusCompare.css}${RhythiaX.ExodusHome.css}${RhythiaX.ExodusBoard.css}${RhythiaX.ExodusKit.css}${RhythiaX.ExodusMarkdown.css}${RhythiaX.ExodusAccount.css}${RhythiaX.ExodusFlair.css}${RhythiaX.ExodusNotify.css}
      .exo{min-height:100vh}
      .exo[data-editing],.exo[data-editing] *,.exo[data-editing] *::before,.exo[data-editing] *::after{transition:none!important}
      .site .me{display:flex;align-items:center;gap:8px;flex:none}
      .site .container{position:relative}
      .site .navbtn{display:none;flex:none}
      .navpop,.me-pop{position:absolute;z-index:60;display:flex;flex-direction:column;min-width:190px;padding:6px;border-radius:5px;background:var(--dialog);box-shadow:0 0 0 1px var(--line-2),0 16px 40px rgba(0,0,0,.35)}
      .navpop[hidden],.me-pop[hidden]{display:none}
      .navpop{top:calc(100% + 6px);left:12px}
      .me-menu{position:relative;display:flex}
      .me-pop{top:calc(100% + 12px);right:0}
      .navpop a,.me-pop a,.me-pop button{display:flex;align-items:center;gap:10px;padding:9px 12px;border:0;border-radius:3px;background:none;color:var(--text-2);text-align:left;font-size:14px;white-space:nowrap;transition:background-color .15s,color .15s}
      .navpop a:hover,.me-pop a:hover,.me-pop button:hover{background:var(--panel-3);color:var(--text)}
      .me-pop .ico{width:16px;height:16px}
      .me-pop [data-signout]{margin-top:4px;padding-top:10px;border-top:var(--rule-w) solid var(--line);border-radius:0 0 3px 3px}
      @media (max-width:760px){.site .navbtn{display:grid}}
      .h-footer{margin-top:104px;padding:52px 0 44px;border-top:var(--rule-w) solid var(--line)}
      [data-variant="float"] .h-footer{padding-top:0;border-top:0}
      [data-variant="float"] .h-footer .container{max-width:var(--w);padding:30px 26px;border-radius:var(--r);background:var(--panel);box-shadow:inset 0 0 0 1px var(--lift-edge),var(--lift)}
      @media (min-width:1001px){[data-variant="float"] .h-footer .container{grid-template-columns:1.8fr repeat(4,minmax(0,1fr))}}
      .h-footer .container{display:grid;grid-template-columns:1.5fr repeat(4,minmax(0,1fr));gap:28px}
      .h-foot-brand img{display:block;height:30px;width:auto}
      .h-foot-brand p{margin:14px 0 18px;font-size:13.5px;line-height:1.6;color:var(--muted)}
      .h-foot-brand p a{color:var(--text-2)}
      .h-foot-col{display:flex;flex-direction:column;gap:11px;font-size:13.5px}
      .h-foot-col a{color:var(--text-2);transition:color .15s}
      .h-foot-col a:hover{color:var(--text)}
      .h-foot-btns{display:flex;flex-wrap:wrap;gap:8px}
      .h-foot-btns .btn{padding:0 12px}
      @media (max-width:1000px){.h-footer .container{grid-template-columns:repeat(2,minmax(0,1fr))}.h-foot-brand{grid-column:1/-1}}
      .site .me .av{width:30px;height:30px;border-radius:50%;background:center/cover var(--panel-2);box-shadow:0 0 0 1px var(--line-2)}
      .brand .re{margin-top:-5px;background-image:linear-gradient(90deg,rgba(var(--ink),.62) 0 42%,rgba(var(--ink),1) 50%,rgba(var(--ink),.62) 58% 100%)}
      @media (max-width:640px){.site .search .lbl,.site .search kbd{display:none}.site .search{padding:0 10px}}
      @media (max-width:420px){.site .container{gap:12px}}</style>
      <style id="variant" media="${look.style === 'lines' ? 'all' : 'not all'}">${A.linesCss}</style>
      <style>.exo[data-search="off"] .site .search{display:none}</style>
      <style id="owntheme"></style><style id="ownpic"></style>
      <div class="exo" data-theme="${look.theme}" data-variant="${look.style}" data-lines="${look.lines}" data-search="${RhythiaX.ExodusPrefs?.exodus?.search === false ? 'off' : 'on'}">
      ${A.sprite}
      <header class="site"><div class="container">
        <a class="brand" href="/" aria-label="Reimagined for Rhythia"><img src="https://www.rhythia.com/navlogo.png" alt="" width="93" height="30"><span class="re" aria-hidden="true">reimagined</span></a>
        <nav aria-label="Rhythia">${NAV.map(([href, label]) => `<a href="${href}">${label}</a>`).join('')}</nav>
        <button class="iconbtn navbtn" type="button" data-navmenu aria-haspopup="menu" aria-expanded="false" aria-controls="navpop" aria-label="Pages">${BARS}</button>
        <div class="navpop" id="navpop" role="menu" aria-label="Rhythia pages" hidden>${NAV.map(([href, label]) => `<a role="menuitem" href="${href}">${label}</a>`).join('')}</div>
        <button class="search" type="button" data-find><svg class="ico"><use href="#i-search"/></svg><span class="lbl">Search Rhythia</span><kbd>Ctrl K</kbd></button>
        <span class="me" id="me"></span>
      </div></header>
      <main id="app"><div id="hero"></div><div id="body"></div></main>
      ${footer()}
      <dialog class="cmp" id="cmp" aria-labelledby="cmp-title"></dialog>
      <div class="toast" id="toast" role="status"></div>
      <div class="tip" id="tip" role="tooltip"></div>
      <dialog class="cmp find" id="find" aria-label="Search Rhythia"></dialog>
      <dialog class="cmp" id="pick" aria-label="Add to showcase"></dialog>
      <dialog class="cmp acct" id="acct" aria-labelledby="ac-title"></dialog>
      </div>`;
  }

  function ensureHost() {
    if (!document.body) return false;
    if (!host) {
      host = document.createElement('div');
      host.id = HOST_ID;
      root = host.attachShadow({ mode: 'open' });
      root.innerHTML = shellMarkup();
      root.addEventListener('click', onShellClick);
      // A map card's Download is a span with role=button (kit.mapTile): Enter and Space press it, as for a button.
      root.addEventListener('keydown', e => {
        if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('[data-file][role="button"]')) { e.preventDefault(); e.target.click(); }
      });
      root.addEventListener('input', onShellInput);
      // The settings (and an own theme) can be read before the shell exists: paint them into it now.
      applyLook();
      RhythiaX.ExodusFlair.start(root);
      RhythiaX.ExodusSeason.start(root);
      RhythiaX.ExodusNotify.start(root, { toast });
    }
    if (host.parentNode !== document.body) document.body.appendChild(host);
    return true;
  }

  // ─── Own themes (core/own-theme.js) ──────────────────────
  // The theme in use, its background picture or video, and the theme editor. The shell's own state reaches it
  // through getters, read each time it is needed.
  const { applyLook, markOwn, readOwnTheme, openEditor, pictureChanged, playOrRest } = RhythiaX.ExodusOwnTheme.create({
    html, root: () => root, host: () => host, app: () => app, look: () => look, meId: () => meId, profileId, pageKey: PAGE_KEY,
  });

  const GEAR = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
  let meId = '';
  // me: the signed-in player, null when signed out, undefined while that is not known yet (nothing is drawn).
  function renderMe(me) {
    const slot = root?.getElementById('me');
    if (!slot) return;
    const friends = RhythiaX.ExodusPrefs?.modules?.friendsList !== false;
    const who = me ? `${me.id}|${me.username}|${me.avatar_url}|${friends}` : String(me);
    if (slot.dataset.who !== who) {
      slot.dataset.who = who;
      // Signed in: account settings (core/account.js) and the profile. Signed out: Rhythia's sign-in.
      // The account menu has Rhythia's own (Friends, Inventory, Settings, Sign out); notifications are the bell.
      const id = esc(me?.id);
      slot.innerHTML = me
        ? `<span class="nt-slot" id="bell"></span>
         <a class="av" href="/player/${id}" aria-label="Your profile" data-tip="<b>${esc(me.username)}</b>" style="background-image:${cssUrl(me.avatar_url)}"></a>
         <span class="me-menu"><button class="iconbtn" type="button" data-me-menu aria-haspopup="menu" aria-expanded="false" aria-controls="me-pop" aria-label="Account menu">${CHEVRON}</button>
           <span class="me-pop" id="me-pop" role="menu" hidden>
             <a role="menuitem" href="/player/${id}">Your profile</a>
             ${friends ? `<a role="menuitem" href="/player/${id}?friends">Friends</a>` : ''}
             <a role="menuitem" href="/player/${id}?tab=inventory">Inventory</a>
             <button role="menuitem" type="button" data-account>${GEAR}Settings</button>
             <button role="menuitem" type="button" data-signout>Sign out</button>
           </span></span>`
        : me === null ? '<button class="btn" type="button" data-signin>Sign in</button>' : '';
    }
    meId = me?.id || '';
    RhythiaX.ExodusNotify.setMe(meId);
    markOwn();
  }

  // ─── Navigation ──────────────────────
  // Same-tab links go through Rhythia's router so its own state stays right
  // when the page is handed back: its matching link if it has one, else a push.
  // A profile is the exception. Exodus loads it with its own requests, and Rhythia's page under it would
  // load the same profile again, so the address changes without Rhythia's router hearing of it. Rhythia's
  // page catches up (catchUp) once one of its own parts is needed: a native button, Settings,
  // "Show Rhythia's page", or the page going back to Rhythia. Other pages use Rhythia's player and
  // buttons, so they always keep Rhythia's page at the address.
  let nativeBehind = false;
  const NAV_STAMP = 'data-rhythiax-exodus-nav';
  const push = href => {
    const idx = (history.state?.idx ?? 0) + 1;
    history.pushState({ usr: null, key: Math.random().toString(36).slice(2, 10), idx }, '', href);
  };
  const tellRhythia = () => dispatchEvent(new PopStateEvent('popstate', { state: history.state }));
  function catchUp() {
    if (!nativeBehind) return false;
    nativeBehind = false;
    tellRhythia();
    return true;
  }
  function navigate(href) {
    root?.querySelectorAll('dialog[open]').forEach(dl => dl.close());
    closeMenus();
    const path = href.split(/[?#]/)[0];
    // Only Rhythia's own links: ones the Classic features add are plain anchors and would reload the page.
    const native = [...document.querySelectorAll('#root a[href]')].find(a => a.getAttribute('href') === href && !a.closest('[class*="rhythiax"]'));
    // Read before the address changes: the route listeners can show the next page during the push itself.
    const was = shownKey();
    // The place on the page being left, for Back (Rhythia's own link may change the address a moment later).
    // The entry is read again here: a browser without the Navigation API does not report Rhythia's own pushes.
    entryKey = entryId(); keepPlace(); keptFor = entryKey;
    // Rhythia's router scrolls after each of its navigations (back to a saved place, or to the top), a moment after
    // Exodus has scrolled where its page wants. The stamp tells core/bridge.js to leave those calls out for a while.
    html.setAttribute(NAV_STAMP, String(Date.now()));
    if (enabled && profileId(path) && allowed(routeKey(path)) && nativeFor !== path) { push(href); nativeBehind = true; }
    else if (native) { nativeBehind = false; native.click(); }
    else { nativeBehind = false; push(href); tellRhythia(); }
    // Another page starts at the top; a player's profile and scores keep the scroll.
    const key = routeKey(path);
    if (key && key !== was) scrollTo(0, 0);
    sync();
  }

  // A pager's … (kit.pager) turns into a field for a page number: Enter goes there through the pager's own page
  // buttons (data-page, or data-tpage in a profile tab), Escape or leaving it empty puts the … back.
  function pageJump(gap) {
    const max = Number(gap.dataset.pgap), key = gap.parentElement.querySelector('[data-tpage]') ? 'tpage' : 'page';
    const input = Object.assign(document.createElement('input'), { type: 'number', min: 1, max, className: 'pg-go', placeholder: '…' });
    input.setAttribute('aria-label', `Page, 1 to ${max}`);
    let done = false;
    const back = () => { if (!done && input.isConnected) { done = true; input.replaceWith(gap); } };
    const go = () => {
      const n = Math.round(Number(input.value));
      if (!(n >= 1 && n <= max)) { back(); return; }
      done = true;
      const b = Object.assign(document.createElement('button'), { type: 'button', hidden: true });
      b.dataset[key] = String(n);
      input.parentElement.append(b); b.click(); b.remove();
    };
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(); } else if (e.key === 'Escape') back(); });
    input.addEventListener('blur', () => { if (!done) (input.value ? go() : back()); });
    gap.replaceWith(input);
    input.focus();
  }

  // A link in a player's text that starts with / can still lead to another site (//host, /\host); the browser follows those.
  const onThisSite = href => { try { return new URL(href, location.href).origin === location.origin; } catch (_) { return false; } };

  function onShellClick(e) {
    const gap = e.target.closest?.('[data-pgap]');
    if (gap) { pageJump(gap); return; }
    // A place inside a row that is itself a link (a flag, a clan tag, a player or a map in a list of scores) opens
    // its own page: in a new tab with Ctrl or Cmd, as a link would.
    // A map's download inside its card (kit.mapTile): the file itself, as the map page's Download gives it.
    const file = e.target.closest?.('[data-file]');
    if (file && e.button === 0) {
      e.preventDefault();
      if (/^https:\/\//.test(file.dataset.file)) { const a = Object.assign(document.createElement('a'), { href: file.dataset.file, download: '', rel: 'noopener' }); document.body.append(a); a.click(); a.remove(); }
      return;
    }
    const inner = e.target.closest?.('[data-link]');
    if (inner && e.button === 0) {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) open(inner.dataset.link, '_blank', 'noopener'); else navigate(inner.dataset.link);
      return;
    }
    const a = e.target.closest?.('a[href]');
    if (a?.dataset.rk && a.closest('#find-res')) keepRecent(a.dataset);
    if (a && !a.target && !e.defaultPrevented && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
      const href = a.getAttribute('href');
      if (href.startsWith('/') && onThisSite(href)) { e.preventDefault(); navigate(href); return; }
    }
    // The account menu and, on a narrow screen, the pages menu: one open at a time, closed by any other click.
    const menuBtn = e.target.closest?.('.site [data-me-menu], .site [data-navmenu]');
    const inMenu = e.target.closest?.('#me-pop, #navpop');
    if (!inMenu || e.target.closest?.('a, button')) closeMenus(menuBtn);
    if (menuBtn) toggleMenu(menuBtn);
    if (e.target.closest?.('.site [data-signout]')) signOut();
    if (e.target.closest?.('.site [data-account]')) accountSettings();
    if (e.target.closest?.('.h-footer [data-cookies]') && !clickNative('Cookie Settings')) toast('Rhythia is still loading. Try again in a moment.');
    if (e.target.closest?.('.site [data-signin]')) {
      if (clickNative('Sign in')) afterNativeDialog(sessionCheck);
      else toast('Rhythia is still loading. Try again in a moment.');
    }
    if (e.target.closest?.('[data-find]')) openFind();
    if (e.target.closest?.('[data-find-retry]')) runFind(root?.getElementById('find-q')?.value || '');
    if (e.target.closest?.('[data-find-clear]')) { try { localStorage.removeItem(RECENT_KEY); } catch (_) {} runFind(root?.getElementById('find-q')?.value || ''); }
    // A click on the backdrop closes the search.
    if (e.target.id === 'find' && e.target.tagName === 'DIALOG') e.target.close();
    // A click on the backdrop closes the showcase picker.
    if (e.target.id === 'pick' && e.target.tagName === 'DIALOG') e.target.close();
  }

  const MENUS = { meMenu: 'me-pop', navmenu: 'navpop' };
  function toggleMenu(btn) {
    const pop = root?.getElementById(MENUS[Object.keys(btn.dataset).find(k => k in MENUS)]);
    if (!pop) return;
    const open = pop.hidden;
    pop.hidden = !open; btn.setAttribute('aria-expanded', String(open));
    if (open) pop.querySelector('a, button')?.focus({ preventScroll: true });
  }
  // keep: the menu's own button, whose click toggles it instead.
  function closeMenus(keep) {
    for (const [key, id] of Object.entries(MENUS)) {
      const btn = root?.querySelector(`.site [data-${key.replace(/[A-Z]/g, c => '-' + c.toLowerCase())}]`), pop = root?.getElementById(id);
      if (!pop || pop.hidden || btn === keep) continue;
      pop.hidden = true; btn?.setAttribute('aria-expanded', 'false');
    }
  }
  // An item of Rhythia's own account menu (on every page): use(item) once the menu shows it, missing(why) when
  // Rhythia has no menu yet or does not open it. The menu opens on pointerdown, not on a click.
  function rhythiaMenu(label, use, missing) {
    catchUp();
    const btn = RhythiaX.ExodusKit.nativeEl('Open profile menu');
    if (!btn) { missing('Rhythia is still loading. Try again in a moment.'); return; }
    btn.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse' }));
    RhythiaX.ExodusKit.whenEl(() => [...document.querySelectorAll('[role="menuitem"]')].find(m => m.textContent.trim() === label), 2000, use,
      () => missing('Rhythia did not open its menu. Try again in a moment.'));
  }
  // Sign out goes through Rhythia's own account menu, so its session ends its way; once its item is gone the
  // header is drawn again for a guest (sessionCheck).
  function signOut() {
    // Rhythia redraws its header once the session is gone; checked then, or after 5 s at the latest.
    rhythiaMenu('Sign out', item => { item.click(); RhythiaX.ExodusKit.whenEl(() => !RhythiaX.ExodusData.session(), 5000, sessionCheck, sessionCheck); }, toast);
  }

  // Rhythia's own buttons (Sign in, Buy with Card) open its dialogs, which sit above Exodus.
  function clickNative(label) {
    const find = () => RhythiaX.ExodusKit.nativeEl(label);
    const late = catchUp(), btn = find();
    if (btn) { btn.click(); return true; }
    if (!late) return false;
    // Rhythia's page was still at an earlier address; it draws the button in a moment.
    RhythiaX.ExodusKit.whenEl(find, 4000, b => b.click());
    return true;
  }

  // ─── Site search (Ctrl K), part of the header on every Exodus page ──────────────────────
  const fmt = n => RhythiaX.ExodusKit.fmt(n, 2);
  const mark = (v, q) => { const s = String(v || ''), i = s.toLowerCase().indexOf(q); return i < 0 ? esc(s) : esc(s.slice(0, i)) + '<mark>' + esc(s.slice(i, i + q.length)) + '</mark>' + esc(s.slice(i + q.length)); };
  const FIND_HINT = '<p class="cap" style="margin:12px 8px">Type at least two letters.</p>';
  let findTimer = 0, findSeq = 0;
  // What was opened from the search lately (players, maps, clans), newest first, kept in this browser only:
  // the last 5 show when the search opens, and the last 2 that match while typing.
  const RECENT_KEY = 'rhythiax_exodus_find_recent', RECENT_MAX = 5;
  const RECENT_PATH = { player: '/player/', map: '/maps/', clan: '/clans/' };
  function recents() {
    try {
      const list = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
      return Array.isArray(list) ? list.filter(x => RECENT_PATH[x?.k] && /^[\w-]{1,64}$/.test(String(x.id))).slice(0, RECENT_MAX) : [];
    } catch (_) { return []; }
  }
  function keepRecent(d) {
    const x = { k: d.rk, id: String(d.rid), name: String(d.rname || '').slice(0, 120), img: String(d.rimg || '').slice(0, 600), sub: String(d.rsub || '').slice(0, 120), tag: String(d.rtag || '').slice(0, 40), flag: /^[A-Z]{2}$/.test(d.rflag || '') ? d.rflag : '' };
    if (!RECENT_PATH[x.k]) return;
    const list = [x, ...recents().filter(r => !(r.k === x.k && r.id === x.id))].slice(0, RECENT_MAX);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(list)); } catch (_) {}
  }
  // A result row; rec carries what the recent list keeps of it.
  const findRow = (rec, title, round) => `<a href="${RECENT_PATH[rec.k]}${esc(rec.id)}" data-rk="${rec.k}" data-rid="${esc(rec.id)}" data-rname="${esc(rec.name)}" data-rimg="${esc(rec.img)}" data-rsub="${esc(rec.sub)}" data-rtag="${esc(rec.tag)}" data-rflag="${esc(rec.flag || '')}"><i ${round ? 'class="round" ' : ''}style="background-image:${cssUrl(rec.img)}"></i><span>${title}<small>${esc(rec.sub)}${rec.flag ? ` · <img src="https://www.rhythia.com/flags/${esc(rec.flag)}.svg" alt="" style="width:14px;vertical-align:-1px"> ${esc(rec.flag)}` : ''}</small></span><em>${esc(rec.tag)}</em></a>`;
  function recentHtml(q) {
    const lq = q.trim().toLowerCase(), list = lq ? recents().filter(r => r.name.toLowerCase().includes(lq)).slice(0, 2) : recents();
    if (!list.length) return '';
    return `<h4>Recent${lq ? '' : '<button type="button" class="link" data-find-clear>Clear</button>'}</h4>${list.map(r => findRow(r, lq ? mark(r.name, lq) : esc(r.name), r.k === 'player')).join('')}`;
  }
  function openFind() {
    const dlg = root?.getElementById('find');
    if (!dlg || dlg.open) return;
    dlg.innerHTML = `<div class="find-body"><label class="field"><svg class="ico" aria-hidden="true"><use href="#i-search"/></svg><span class="sr">Search Rhythia</span><input id="find-q" type="search" placeholder="Players, maps or clans" autocomplete="off"></label>
      <div class="find-res" id="find-res">${recentHtml('') || FIND_HINT}</div></div>`;
    dlg.classList.remove('closing');
    dlg.showModal();
    root.getElementById('find-q').focus();
  }
  // The arrow keys mark a result (findAt, -1 for none) and Enter opens it, or the first one; Enter before the results
  // are there opens the first as soon as they come (findEnter).
  let findAt = -1, findEnter = false, findBusy = false;
  const findLinks = () => [...(root?.querySelectorAll('#find-res a') || [])];
  function findMark(i) {
    const list = findLinks();
    findAt = list.length ? (i + list.length) % list.length : -1;
    list.forEach((a, k) => a.classList.toggle('on', k === findAt));
    list[findAt]?.scrollIntoView({ block: 'nearest' });
  }
  function findOpen() {
    const a = findLinks()[Math.max(findAt, 0)];
    if (a) a.click();
    return Boolean(a);
  }
  async function runFind(q) {
    const box = root?.getElementById('find-res'), seq = ++findSeq;
    if (!box) return;
    findAt = -1;
    if (q.trim().length < 2) { findEnter = findBusy = false; box.innerHTML = recentHtml('') || FIND_HINT; return; }
    const recent = recentHtml(q);
    box.innerHTML = recent + '<div class="skeleton" style="margin:16px 8px;width:50%"></div><div class="skeleton" style="margin:10px 8px;width:35%"></div>';
    findBusy = true;
    try {
      const r = await RhythiaX.ExodusData.post('enhancedSearch', { text: q.trim(), limit: 5 });
      if (seq !== findSeq) return;
      findBusy = false;
      const lq = q.trim().toLowerCase(), hl = v => mark(v, lq);
      const users = (r.users || []).map(u => findRow({ k: 'player', id: u.id, name: u.username, img: u.avatar_url, sub: 'Player', flag: /^[A-Z]{2}$/.test(u.flag || '') ? u.flag : '', tag: 'Profile →' }, hl(u.username), true)).join('');
      const maps = (r.beatmaps || []).map(b => findRow({ k: 'map', id: b.id, name: b.title, img: b.previewImage?.small || b.image, sub: `by ${b.ownerUsername} · ★ ${fmt(b.starRating)}`, tag: RhythiaX.ExodusKit.status(b)[0].toLowerCase() }, hl(b.title))).join('');
      const clans = (r.clans || []).map(c => findRow({ k: 'clan', id: c.id, name: c.name, img: c.avatar_url, sub: `Clan · [${c.acronym}]`, tag: 'Clan →' }, hl(c.name))).join('');
      box.innerHTML = recent + ((users ? `<h4>Players</h4>${users}` : '') + (maps ? `<h4>Maps</h4>${maps}` : '') + (clans ? `<h4>Clans</h4>${clans}` : '') || '<p class="cap" style="margin:12px 8px">Nothing found.</p>');
      if (findEnter) { findEnter = false; findOpen(); }
    } catch (e) {
      if (seq !== findSeq) return;
      findBusy = false;
      findEnter = false;
      console.warn('Exodus search failed', e);
      box.innerHTML = '<p class="cap" style="margin:12px 8px">Rhythia’s search did not answer. <button type="button" class="link" data-find-retry>Try again</button></p>';
    }
  }
  function onShellInput(e) {
    if (e.target.id !== 'find-q') return;
    clearTimeout(findTimer);
    const v = e.target.value;
    findTimer = setTimeout(() => { findTimer = 0; runFind(v); }, 220);
  }
  addEventListener('keydown', e => {
    if (!html.classList.contains(ON_CLASS)) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && RhythiaX.ExodusPrefs?.exodus?.search !== false) { e.preventDefault(); openFind(); }
    // Escape closes the search at once instead of first clearing the field.
    const dlg = root?.getElementById('find');
    if (dlg?.open && root.activeElement?.id === 'find-q') {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); findMark(e.key === 'ArrowDown' ? findAt + 1 : findAt < 0 ? -1 : findAt - 1); }
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        const q = root.activeElement.value;
        // Results still on their way (or not asked yet): the first one opens when they come.
        if (findTimer || findBusy) { findEnter = true; if (findTimer) { clearTimeout(findTimer); findTimer = 0; runFind(q); } }
        else findOpen();
      }
    }
    if (e.key === 'Escape' && dlg?.open) { e.preventDefault(); dlg.close(); }
    if (e.key === 'Escape') closeMenus();
  });

  function openSettings() {
    catchUp();
    const btn = RhythiaX.ExodusKit.nativeEl('Settings');
    if (!btn) return false;
    btn.click();
    afterNativeDialog(afterSettings);
    return true;
  }
  // When Rhythia's Settings close, the header and the player's profile are read again: avatar, banner, flag or
  // name may have changed. The later pass catches a picture Rhythia finishes late, on the same profile only.
  function afterSettings() {
    sessionCheck();
    RhythiaX.ExodusData.forgetSelf();
    if (meId) { cache.delete(String(meId)); RhythiaX.ExodusData.forget(String(meId)); }
    RhythiaX.ExodusData.signedIn().then(renderMe).catch(() => {});
    const id = shownFor;
    refresh();
    setTimeout(() => { if (shownFor === id) refresh(); }, 20000);
  }
  // Runs fn once the Rhythia dialog (or confirmation) that just opened has closed. A dialog that never shows within
  // 5 s is not waited for.
  function afterNativeDialog(fn) {
    let seen = false;
    const check = () => {
      const open = [...document.querySelectorAll('[role="dialog"],[role="alertdialog"]')].some(d => !d.closest('#root'));
      if (open) { seen = true; return; }
      if (!seen) return;
      watch.disconnect();
      fn();
    };
    const watch = new MutationObserver(check);
    watch.observe(document.body, { childList: true, subtree: true });
    check();
    setTimeout(() => { if (!seen) watch.disconnect(); }, 5000);
  }

  // Signing in or out in Rhythia's dialog, or in another tab: when the player changes, the header and the page are
  // drawn again for the new player (or for a guest). Checked when Rhythia's dialog closes and when the tab comes
  // back, so nothing polls. A renewed token of the same player changes nothing, and while another look has the page
  // nothing is drawn (the next Exodus page draws its own header).
  let lastSession = RhythiaX.ExodusData.session();
  function sessionCheck() {
    const s = RhythiaX.ExodusData.session();
    if (s === lastSession) return;
    lastSession = s;
    RhythiaX.ExodusData.signedIn().then(me => {
      if (me === undefined || String(me?.id || '') === String(meId)) return;
      // Pages kept in this tab were read for the player before (a profile's friend button).
      cache.clear();
      if (!active()) return;
      renderMe(me);
      if (/^\d+$/.test(shownFor)) refresh(); else reshow();
    }).catch(() => {});
  }
  addEventListener('storage', sessionCheck);
  addEventListener('focus', sessionCheck);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sessionCheck(); });

  // Exodus's own Settings window (core/account.js): it opens at once and saves like Rhythia's.
  const HANDOFF = {
    banner: 'Opening Rhythia’s Settings. Click the banner to change it.',
    avatar: 'Opening Rhythia’s Settings. Click your avatar to change it.',
    name: 'Opening Rhythia’s Settings. Name changes are under Username.',
    login: 'Opening Rhythia’s Settings. Login is at the bottom.',
  };
  function accountSettings() {
    if (!meId) { rhythiaSettings(); return; }
    const mine = String(meId), forgetMe = () => { cache.delete(mine); return RhythiaX.ExodusData.forget(mine); };
    RhythiaX.ExodusAccount.open({
      dlg: root.getElementById('acct'),
      me: RhythiaX.ExodusData.cachedSelf(),
      toast,
      saveAbout: async (bio, links) => { const r = await RhythiaX.ExodusData.actions.saveAbout(bio, links); await forgetMe(); return r; },
      rhythiaSettings: why => { if (HANDOFF[why]) toast(HANDOFF[why]); rhythiaSettings(); },
      onSaved: async () => {
        await forgetMe();
        RhythiaX.ExodusData.signedIn().then(renderMe).catch(() => {});
        if (shownFor === mine) refresh();
      },
    });
  }

  // Rhythia's Settings: its button on the player's own profile, or Profile settings in its account menu on any
  // other page. Without the menu Exodus goes to the profile first (Rhythia's page keeps rendering under Exodus)
  // and opens Settings once it is there.
  function rhythiaSettings() {
    if (openSettings()) return;
    if (!meId) return;
    rhythiaMenu('Profile settings', item => { item.click(); afterNativeDialog(afterSettings); }, settingsOnProfile);
  }
  function settingsOnProfile() {
    if (profileId() !== String(meId)) navigate(`/player/${meId}`);
    catchUp();
    RhythiaX.ExodusKit.whenEl(() => RhythiaX.ExodusKit.nativeEl('Settings'), 8000, () => openSettings());
  }
  // The shell's #toast, with one timer for it whoever shows it (core/kit.js).
  function toast(m) { if (root) RhythiaX.ExodusKit.toast(root, m); }

  // Fresh data for the profile on screen, swapped in quietly where the viewer is (once the page is idle). It
  // stops when the page is left; a community history read in this tab in the last three hours is reused.
  async function refresh() {
    // After a change on this page the copy on screen predates it, so it is no fallback (null: none at all).
    const id = shownFor, view = viewAc, prev = drawn?.changed ? null : drawn?.data;
    if (!/^\d+$/.test(id) || !app || !view) return;
    cache.delete(id);
    RhythiaX.ExodusData.forget(id);
    let res;
    try { res = await loadFresh(id, view, prev); } catch (_) { return; }
    if (view.signal.aborted || shownFor !== id || !app) return;
    settle(id, res, view);
  }

  function showNative() {
    nativeFor = location.pathname;
    catchUp();
    sync();
  }

  function returnButton() {
    let btn = document.getElementById(RETURN_ID);
    const want = enabled && Boolean(routeKey()) && nativeFor === location.pathname;
    if (!want) { btn?.remove(); return; }
    if (!document.body) return;
    if (!btn) {
      btn = document.createElement('button');
      btn.id = RETURN_ID;
      btn.type = 'button';
      btn.textContent = 'Back to Exodus';
      btn.addEventListener('click', () => { nativeFor = ''; sync(); scrollTo(0, 0); });
    }
    if (btn.parentNode !== document.body) document.body.appendChild(btn);
  }

  // ─── Profile loading ──────────────────────
  function skeleton() {
    root.getElementById('hero').innerHTML = `<section class="hero loading" aria-busy="true"><div class="banner wash"></div><div class="container">
      <div class="hero-main"><div class="avatar skeleton" style="border-radius:6px"></div>
        <div class="who" style="flex:1"><div class="skeleton" style="width:min(320px,60%);height:34px;border-radius:4px"></div><div class="skeleton" style="width:min(420px,80%);margin-top:16px"></div></div></div>
      <div class="strip panel"><div class="skeleton" style="width:100%;height:42px;border-radius:4px"></div></div></div></section>`;
    root.getElementById('body').innerHTML = '';
  }

  // What the page that could not be drawn was, in "Exodus could not load …".
  const FAILED_WHAT = {[HOME]: 'the home page', [BOARD]: 'the leaderboards', maps: 'the maps', skins: 'the skins', clans: 'the clans', wiki: 'the wiki', changelog: 'the changelog',
    support: 'the support page', titles: 'the titles', credits: 'the credits', criteria: 'the ranking criteria', teamranked: 'Team Ranked'};
  const failedWhat = id => FAILED_WHAT[id] || (id.startsWith('collections') ? 'the collections' : {k: 'this collection', c: 'this clan', s: 'this score', m: 'this map'}[/^[kcsm]\d/.test(id) ? id[0] : ''] || 'this profile');
  function failed(err, id) {
    root.getElementById('hero').innerHTML = '';
    root.getElementById('body').innerHTML = `<div class="container"><div class="empty" style="padding:120px 0"><b>Exodus could not load ${failedWhat(id)}</b>${esc(err?.message || err)}
      <div style="margin-top:16px;display:flex;gap:8px;justify-content:center"><button class="btn primary" type="button" data-retry="${esc(id)}">Try again</button><button class="btn" type="button" data-native>Show Rhythia's page</button></div></div></div>`;
    root.querySelector('[data-retry]').addEventListener('click', () => { cache.delete(id); shownFor = ''; sync(); });
    root.querySelector('.empty [data-native]').addEventListener('click', showNative);
  }

  // After a change on Rhythia the kept copies of this profile (id: the profile the action was for, read before
  // waiting) are out of date.
  // The page on screen then holds the change only in its own state, so it is not redrawn from its data again.
  function forgetting(fn, id) {
    return async (...args) => {
      const res = await fn(...args);
      cache.delete(id);
      RhythiaX.ExodusData.forget(id);
      if (drawn && String(drawn.data.profile?.id) === id) drawn.changed = true;
      return res;
    };
  }
  // An owner's action goes out only while the session is still that owner's (an account switch since the
  // page was drawn would otherwise write to the new account).
  function asOwner(fn, id) {
    return async (...args) => {
      const me = await RhythiaX.ExodusData.signedIn();
      if (me === null) throw new Error('Sign in to Rhythia first');
      if (!me) throw new Error('Could not check who is signed in. Try again.');
      if (String(me.id) !== id) throw new Error('You are signed in as another player now. Reload the page.');
      return fn(...args);
    };
  }

  // Who is signed in comes from the session, never from saved data: a copy saved for one account must not
  // show another account's own tools. Unknown while this tab has not read the session yet (owner tools then
  // appear once it has).
  const viewer = D => {
    const me = RhythiaX.ExodusData.knownSelf();
    return { me, owner: Boolean(me && D.profile && String(me.id) === String(D.profile.id)) };
  };

  function context(D, v) {
    const a = RhythiaX.ExodusData.actions, id = String(D.profile?.id ?? ''), view = viewAc;
    const mine = fn => forgetting(asOwner(fn, id), id);
    return {
      owner: v.owner,
      signedIn: v.me,
      actions: { saveAbout: mine(a.saveAbout), setPinned: mine(a.setPinned), addFriend: forgetting(a.addFriend, id), removeFriend: forgetting(a.removeFriend, id), report: a.report, setShowcase: mine(a.setShowcase), searchShowcase: RhythiaX.ExodusData.searchShowcase, equip: mine(RhythiaX.ExodusData.equip) },
      // The header's Settings window (core/account.js), where a Name Change item is used.
      account: accountSettings,
      // Map art for lists shown later (Spin, VR); it also goes into the data this tab keeps.
      moreMeta: ids => RhythiaX.ExodusData.mapMetaFor(ids, view?.signal).then(meta => { Object.assign(D.meta, meta); return meta; }),
      showNative,
      go: navigate,
    };
  }

  function mount(D, opts = {}) {
    app?.destroy();
    app = null;
    const v = viewer(D);
    renderMe(v.me);
    drawn = { data: D, owner: v.owner };
    try {
      app = RhythiaX.ExodusApp(host, structuredClone(D), { ...context(D, v), page: pageOf(), ...opts });
    } catch (err) {
      console.error('Exodus render failed', err);
      failed(err, shownFor);
    }
    companion();
  }

  // The companion comes with a seasonal event (core/season.js): only while one runs.
  function companion() {
    if (!app || !drawn || RhythiaX.ExodusPrefs?.modules?.companion === false || !RhythiaX.ExodusSeason.live) { pet?.destroy(); pet = null; return; }
    pet = pet || RhythiaX.Companion.mount({ anchor: () => root?.querySelector('#hero .avatar'), key: RhythiaX.Companion.PLACE_KEYS.exodus });
    pet.refresh();
  }

  const sameData = (a, b) => {
    const strip = d => JSON.stringify({ ...d, fetchedAt: 0, meta: 0 });
    return Boolean(a && b) && strip(a) === strip(b);
  };

  // Fresh data drawn quietly in place of what is on screen, as soon as the page is idle (nothing open or
  // half-done); only the newest waiting one is drawn, and none once the page is left or once the player has
  // changed something its requests predate (startedAt).
  let swapWant = null, swapTimer = 0;
  function stopSwap() { clearInterval(swapTimer); swapTimer = 0; swapWant = null; }
  function swapIn(key, data, draw, startedAt) {
    swapWant = { key, data, draw, startedAt };
    const tick = () => {
      const want = swapWant;
      if (!want || shownFor !== want.key || !app || (want.startedAt && RhythiaX.ExodusData.stale(want.key, want.startedAt))) { stopSwap(); return; }
      if (!app.idle()) return;
      stopSwap();
      const y = scrollY, state = app.state();
      want.draw(want.data, { quiet: true, state });
      scrollTo(0, y);
    };
    tick();
    if (swapWant && !swapTimer) swapTimer = setInterval(tick, 400);
  }

  // A profile load, asked again when the player changed something while it ran (its answers may predate it).
  async function loadFresh(id, view, prev) {
    for (let i = 0; ; i++) {
      const res = await RhythiaX.ExodusData.load(id, view.signal, prev);
      // The map-art waves reject when the page is left; nothing may be listening by then.
      res.metaFirst?.catch(() => {}); res.metaPending?.catch(() => {});
      if (i >= 2 || !RhythiaX.ExodusData.stale(id, res.startedAt)) return res;
    }
  }

  // Fresh profile data in: kept for this tab, drawn (quietly, when the page on screen differs or was drawn for
  // another viewer), then map art in two waves and a late community history fill it in.
  function settle(id, res, view) {
    // Still older than a change the player made (they kept changing things): drawn only if nothing is.
    const outdated = RhythiaX.ExodusData.stale(id, res.startedAt);
    if (!outdated) remember(id, { at: Date.now(), data: res.data });
    // The session has been read by now: the header follows it at once, the page waits for its swap.
    if (app) renderMe(RhythiaX.ExodusData.knownSelf());
    if (!app) mount(res.data);
    else if (outdated) return;
    else if (!sameData(drawn?.data, res.data) || viewer(res.data).owner !== drawn?.owner) swapIn(id, res.data, mount, res.startedAt);
    else { stopSwap(); drawn.data = res.data; renderMe(RhythiaX.ExodusData.knownSelf()); }
    const live = () => !view.signal.aborted && shownFor === id && app;
    res.historyLate?.then(hist => {
      if (!hist || !live()) return;
      res.data.history = hist;
      app.updateHistory?.(hist);
    }, () => {});
    (async () => {
      for (const wave of [res.metaFirst, res.metaPending]) {
        if (!wave) continue;
        const meta = await wave.catch(() => null);
        if (!live()) return;
        if (!meta || !Object.keys(meta).length) continue;
        Object.assign(res.data.meta, meta);
        app.updateMeta(meta);
      }
    })();
  }

  // Paint at once from memory or the saved snapshot, then swap fresh data in quietly.
  async function show(id) {
    if (shownFor === id && (app || loading)) { app?.page(pageOf()); return; }
    unmountApp();
    shownFor = id;
    const view = new AbortController();
    viewAc = view;
    const current = () => viewAc === view && shownFor === id;
    const hit = cache.get(id);
    if (hit && Date.now() - hit.at < CACHE_MS) {
      mount(hit.data);
      // Drawn for whoever this tab knew; once the session is read, a different owner state draws it again.
      RhythiaX.ExodusData.signedIn(view.signal).then(() => {
        if (!current() || !app || !drawn) return;
        renderMe(RhythiaX.ExodusData.knownSelf());
        if (viewer(drawn.data).owner !== drawn.owner) { if (drawn.changed) reshow(); else swapIn(id, drawn.data, mount); }
      }, () => {});
      return;
    }
    loading = view;
    // A short grace period, so a snapshot that arrives quickly never shows the skeleton first.
    const skel = setTimeout(() => { if (current() && !app) skeleton(); }, 350);
    // The saved copy is read once: painted first, and the load falls back on it.
    const saved = RhythiaX.ExodusData.snapshot(id).catch(() => null);
    const fresh = loadFresh(id, view, saved);
    fresh.catch(() => {});
    const snap = await saved;
    if (snap && current() && !app) mount(snap);
    let res;
    try {
      res = await fresh;
    } catch (err) {
      clearTimeout(skel);
      if (!current()) return;
      loading = null;
      if (!app) failed(err, id);
      return;
    }
    clearTimeout(skel);
    if (!current()) return;
    loading = null;
    settle(id, res, view);
  }

  // ─── Home page ──────────────────────
  function homeSkeleton() {
    root.getElementById('hero').innerHTML = '';
    root.getElementById('body').innerHTML = `<div class="h-page"><section class="h-hero" aria-busy="true"><div class="h-stage"><i class="h-shade"></i></div>
      <div class="container h-grid"><div class="h-copy"><div class="skeleton" style="width:140px;height:30px;border-radius:4px"></div>
        <div class="skeleton" style="width:min(520px,90%);height:72px;margin-top:22px;border-radius:5px"></div><div class="skeleton" style="width:min(420px,80%);margin-top:22px"></div></div></div></section></div>`;
  }

  function mountHome(D, opts = {}) {
    // A quiet refresh keeps the playing video instead of starting it again.
    const video = opts.quiet ? root.querySelector('.h-stage video') : null;
    video?.remove();
    app?.destroy();
    app = null;
    // D.me is undefined while who is signed in is not known for this copy (core/data.js homeSnapshot).
    renderMe(D.me ? { id: D.me.id, username: D.me.username, avatar_url: D.me.avatar } : D.me);
    try {
      app = RhythiaX.ExodusHome(host, structuredClone(D), { leaderboard: RhythiaX.ExodusData.leaderboard, clickNative, video, ...opts });
    } catch (err) {
      console.error('Exodus home render failed', err);
      failed(err, HOME);
    }
  }

  // Same as a profile: paint from memory or the saved copy at once, then bring in fresh numbers.
  async function showHome() {
    if (shownFor === HOME && (app || loading)) return;
    unmountApp();
    shownFor = HOME;
    // The kept page holds the signed-in player's parts: it is used only by the same account.
    const hit = cache.get(HOME);
    if (hit && Date.now() - hit.at < CACHE_MS && hit.data.meTag === RhythiaX.ExodusData.viewerTag()) { mountHome(hit.data); return; }
    const controller = new AbortController();
    loading = controller;
    viewAc = controller;
    const current = () => viewAc === controller && shownFor === HOME;
    const skel = setTimeout(() => { if (current() && !app) homeSkeleton(); }, 350);
    const fresh = RhythiaX.ExodusData.loadHome(controller.signal);
    fresh.catch(() => {});
    const snap = await RhythiaX.ExodusData.homeSnapshot().catch(() => null);
    const mountedAt = Date.now();
    if (snap && current() && !app) mountHome(snap);
    let data;
    try {
      data = await fresh;
    } catch (err) {
      clearTimeout(skel);
      if (!current()) return;
      loading = null;
      if (!app) failed(err, HOME);
      return;
    }
    clearTimeout(skel);
    if (!current()) return;
    loading = null;
    remember(HOME, { at: Date.now(), data });
    if (!app) { mountHome(data); return; }
    // A copy from the last two minutes is fresh enough (unless it left out the signed-in parts); an older one
    // is swapped once the entrance has played and the page is idle.
    if (snap && Date.now() - Date.parse(snap.fetchedAt) < 120000 && snap.me !== undefined) return;
    await new Promise(r => setTimeout(r, Math.max(0, mountedAt + 1600 - Date.now())));
    if (!current() || !app) return;
    swapIn(HOME, data, mountHome);
  }

  // ─── Leaderboards: the view loads its own pages as the address changes ──────
  function showBoard() {
    if (shownFor === BOARD && app) { app.page(); return; }
    unmountApp();
    shownFor = BOARD;
    RhythiaX.ExodusData.signedIn().then(me => { if (shownFor === BOARD) renderMe(me); }).catch(() => {});
    try {
      app = RhythiaX.ExodusBoard(host, { go: navigate, clickNative });
    } catch (err) {
      console.error('Exodus leaderboards render failed', err);
      failed(err, BOARD);
    }
  }

  // ─── Scores, maps and the map list ──────
  function showView(key) {
    if (shownFor === key && app) { app.page?.(); return; }
    unmountApp();
    shownFor = key;
    RhythiaX.ExodusData.signedIn().then(me => { if (shownFor === key) renderMe(me); }).catch(() => {});
    // Each page file registers itself in RhythiaX.ExodusPages (exodus/pages/*.js).
    const P = RhythiaX.ExodusPages, name = key.startsWith('collections') ? 'collections' : { s: 'score', m: 'map', c: 'clan', k: 'collection' }[/^[smck]\d/.test(key) ? key[0] : ''] || key;
    try {
      const ctx = { id: key.replace(/^[smck](?=\d)/, ''), go: navigate, clickNative, dock, showNative, afterNativeDialog };
      app = P[name](host, ctx);
    } catch (err) {
      console.error('Exodus view render failed', err);
      failed(err, key);
    }
  }

  // ─── Rhythia's own players inside Exodus (core/dock.js) ──────
  // A page lays Rhythia's player over a slot of its own (ctx.dock); leaving the page releases it.
  function dock(slot) { return RhythiaX.ExodusDock.dock(slot, root.getElementById('app')); }
  function undock() { RhythiaX.ExodusDock.undock(); }

  function unmountApp() {
    undock();
    stopSwap();
    loading?.abort();
    loading = null;
    viewAc?.abort();
    viewAc = null;
    // A page's dialogs go with it (Back and Forward close none); the header's search and the account window stay.
    // Pages take their size classes off the shared dialogs when one closes, but that close event comes after the
    // page has stopped listening.
    root.querySelectorAll('dialog[open]:not(#find):not(#acct)').forEach(dl => dl.close());
    root.getElementById('cmp').className = 'cmp';
    root.getElementById('pick').className = 'cmp';
    app?.destroy();
    app = null;
    drawn = null;
    pet?.destroy();
    pet = null;
    shownFor = '';
  }

  // ─── Takeover sync ──────────────────────
  // Exodus only marks the page it owns (ON_CLASS); whatever else runs on Rhythia watches that mark itself.
  // Rhythia's /friends and /inventory belong to the signed-in player: Exodus opens them on that player's profile (the
  // friends window, the Inventory tab), in place of the address. Signed out, Rhythia's own page answers (it sends a
  // guest home).
  // With a session the page waits for the player instead of being handed to Classic meanwhile; Rhythia's own page
  // stays where it is behind Exodus (nativeBehind) rather than loading the profile too. Asked once per visit
  // (ownFor), so a session Rhythia no longer accepts ends on Rhythia's page.
  const OWN_PATHS = { '/friends': '?friends', '/inventory': '?tab=inventory' };
  let ownFor = '';
  async function ownPage(to) {
    const me = await RhythiaX.ExodusData.signedIn().catch(() => undefined);
    if (me && enabled && OWN_PATHS[location.pathname.replace(/\/+$/, '')] === to) {
      history.replaceState(history.state, '', `/player/${me.id}${to}`);
      nativeBehind = true;
    }
    sync();
  }
  function sync() {
    const path = location.pathname.replace(/\/+$/, ''), to = OWN_PATHS[path];
    if (!to) ownFor = '';
    else if (enabled && ownFor !== path && RhythiaX.ExodusData.session()) { ownFor = path; ownPage(to); return; }
    const on = active();
    if (html.classList.contains(ON_CLASS) !== on) html.classList.toggle(ON_CLASS, on);
    returnButton();
    // An own theme's video plays only while Exodus shows the page.
    playOrRest();
    if (on) {
      if (!ensureHost()) return;
      if (profileId()) show(profileId()); else if (isBoard()) showBoard(); else if (viewKey()) showView(viewKey()); else showHome();
      markOwn();
      RhythiaX.ExodusSeason.page();
      RhythiaX.ExodusFlair.page();
    } else {
      // Leaving Exodus closes the theme editor without saving.
      RhythiaX.ExodusThemeEditor.close();
      // The bell stops asking while no Exodus page shows it; the next page's header starts it again (renderMe).
      RhythiaX.ExodusNotify.setMe('');
      if (app || loading) unmountApp();
      catchUp();
      freePage();
    }
  }

  // With Exodus on, the background loads only Exodus (engines.js). Once the settings are known and this
  // page is not Exodus's, the background is told, and the other look runs in this tab. It is told once; a
  // hand-off it could not do is asked again on the next change of page.
  let settled = false, freed = false, freeing = false;
  function freePage() {
    if (!settled || freed || freeing) return;
    freeing = true;
    let ask;
    try { ask = Promise.resolve(chrome.runtime.sendMessage({ type: 'rhythiax-page-free' })); } catch (_) { ask = Promise.resolve(null); }
    ask.then(reply => { if (reply?.ok) freed = true; }, () => {}).finally(() => { freeing = false; });
  }

  let queued = false;
  function queueSync() {
    if (queued) return;
    queued = true;
    queueMicrotask(() => { queued = false; sync(); });
  }

  // The query counts too: the leaderboards keep their page, mode and filter in it.
  let lastPath = location.pathname + location.search;
  // An extension reloaded or updated under this tab leaves this script running without chrome.storage or the
  // background: the next page would say online history is off and save nothing. It loads in full instead,
  // with the extension as it is now.
  const left = () => { try { return !chrome.runtime.id; } catch (_) { return true; } };
  let reloading = false;
  function onRoute() {
    if (location.pathname + location.search === lastPath) return;
    lastPath = location.pathname + location.search;
    if (reloading || left()) { if (!reloading) { reloading = true; location.reload(); } return; }
    if (nativeFor && nativeFor !== location.pathname) nativeFor = '';
    sync();
  }

  new MutationObserver(() => { onRoute(); if (active() && (!host || host.parentNode !== document.body)) queueSync(); })
    .observe(html, { childList: true, subtree: true });
  // ─── Place on the page ──────────────────────
  // Back and Forward return to where the page was scrolled. Every history entry has a key in its state (Rhythia's
  // router and push() both write one): the place is kept under it when the entry is left, and scrolled to again
  // once the page there is tall enough for it. Rhythia's own scrolling is held meanwhile (the stamp, as in
  // navigate()), and anything the player does ends the wait. An entry with no place kept is left to Rhythia.
  // The entry a tab was loaded at has no key yet, only its number.
  const places = new Map();
  const entryId = () => { const s = history.state; return s?.key || `i${s?.idx ?? 0}`; };
  let entryKey = entryId(), keptFor = null, placing = null;
  function keepPlace() {
    if (!entryKey) return;
    places.delete(entryKey); places.set(entryKey, scrollY);
    if (places.size > 60) places.delete(places.keys().next().value);
  }
  function endPlacing() { placing?.abort(); placing = null; }
  function goToPlace(y) {
    endPlacing();
    const ac = placing = new AbortController(), until = Date.now() + 4000;
    for (const t of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(t, endPlacing, { capture: true, passive: true, signal: ac.signal });
    const step = () => {
      if (ac.signal.aborted) return;
      if (!html.classList.contains(ON_CLASS)) { endPlacing(); return; }
      const room = html.scrollHeight - innerHeight;
      scrollTo(0, Math.max(0, Math.min(y, room)));
      if (room >= y || Date.now() > until) endPlacing(); else setTimeout(step, 100);
    };
    setTimeout(step, 0);
  }
  // On every change of history entry; back: the player's own Back or Forward.
  function onEntry(back) {
    const key = entryId();
    if (key === entryKey) return;
    if (keptFor !== entryKey) keepPlace();
    keptFor = null; entryKey = key;
    endPlacing();
    if (!back) return;
    const y = places.get(key);
    if (y == null) { html.removeAttribute(NAV_STAMP); return; }
    html.setAttribute(NAV_STAMP, String(Date.now()));
    goToPlace(y);
  }

  // Back and Forward reach Rhythia's router as well, so its page is at the address again.
  addEventListener('popstate', e => { if (e.isTrusted) nativeBehind = false; onEntry(e.isTrusted); onRoute(); });
  // Fires in the content-script world as soon as the URL changes, before React renders.
  if (window.navigation?.addEventListener) window.navigation.addEventListener('currententrychange', e => { onEntry(e.navigationType === 'traverse'); onRoute(); });
  sync();

  // ─── Settings ──────────────────────
  function readSettings(result) {
    const X = RhythiaX.SettingsSchema;
    enabled = result.rhythiaxExodus === true;
    const theme = THEMES.includes(result.rhythiaxTheme) ? result.rhythiaxTheme : 'reimagined';
    const font = X.read(result, 'exodus.font'), lines = X.read(result, 'exodus.lineWidth'), width = X.find('exodus.lineWidth');
    look = { theme, style: result.rhythiaxExodusStyle === 'float' ? 'float' : 'lines', font: RhythiaX.ExodusThemes.FONTS[font] ? font : 'default',
      lines: width.options.some(([k]) => k === lines) ? lines : width.default };
    const prefs = {
      modules: Object.fromEntries(['playerCompare', 'statHistory', 'titleProgression', 'advancedStats', 'friendsList', 'easterEggs', 'atlasLinks', 'nearRank', 'mapSearch', 'companion'].map(k => [k, X.read(result, `modules.${k}`) !== false])),
      // Near your rank's values and bar on each play of the top (pages/profile-scores.js).
      nearOnPlays: X.read(result, 'options.nearRank.onPlays') !== false,
      exodus: X.exodusOptions(result),
      // Map types without online history (shared/map-kinds-basic.js): its types show or go with the page drawn again.
      mapKindsOffline: X.read(result, 'mapKindsOffline') === true,
    };
    RhythiaX.ExodusPrefs = prefs;
    // How often the Easter eggs play (core/flair.js) is read as it goes; changing it redraws nothing.
    const eggs = X.read(result, 'options.easterEggs.frequency');
    pages = prefs.exodus.pages;
    readOwnTheme(result);
    settled = true;
    try {
      localStorage.setItem(MIRROR_KEY, enabled ? '1' : '0');
      localStorage.setItem(LOOK_KEY, `${look.theme}|${look.style}`);
      localStorage.setItem(PAGES_KEY, pages.join(','));
    } catch (_) {}
    applyLook();
    // A changed feature switch rebuilds the page on screen from its kept copy; the font and the line width are only
    // restyled (applyLook).
    const seen = JSON.stringify({ ...prefs, exodus: { ...prefs.exodus, font: undefined, lineWidth: undefined } });
    prefs.eggs = eggs;
    const changed = prefsSeen && seen !== prefsSeen;
    prefsSeen = seen;
    if (changed && app) { reshow(); return; }
    sync();
  }

  // The page on screen drawn again from the start, where the viewer was.
  function reshow() {
    if (!app) return;
    const y = scrollY;
    unmountApp();
    sync();
    requestAnimationFrame(() => scrollTo(0, y));
  }

  // After the online-history choice, the page on screen is drawn again with (or without) community history.
  RhythiaX.CommunityConsentNotice.onChoice(() => {
    cache.clear();
    reshow();
  });
  // The popup's Clear history, or a switch to This device: nothing kept in this tab brings the community
  // history back. A profile on screen is drawn again in place without it (no request); a page still loading,
  // or another page, is drawn again from the start.
  RhythiaX.ExodusData.onHistoryChange(() => {
    cache.clear();
    if (!app) return;
    if (/^\d+$/.test(shownFor) && drawn && !drawn.changed && !loading) {
      const data = { ...drawn.data, history: (drawn.data.history || []).slice(-1) };
      swapIn(shownFor, data, mount);
      return;
    }
    reshow();
  });

  const KEYS = { rhythiaxExodus: false, rhythiaxExodusStyle: 'lines', rhythiaxTheme: 'reimagined', rhythiaxModules: {}, rhythiaxModuleOptions: {}, rhythiaxExodusOptions: {}, rhythiaxMapKindsOffline: false,
    [RhythiaX.ExodusThemes.LIST_KEY]: [], [RhythiaX.ExodusThemes.ACTIVE_KEY]: '' };
  chrome.storage.local.get(KEYS, readSettings);
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    // The active theme's picture replaced from another tab (core/own-theme.js).
    pictureChanged(changes);
    if (!Object.keys(KEYS).some(k => k in changes)) return;
    chrome.storage.local.get(KEYS, readSettings);
  });
  // The popup asks the tab in front to open the theme editor; it answers whether it could.
  chrome.runtime.onMessage.addListener((message, _sender, reply) => {
    if (message?.type !== 'rhythiax-theme-editor') return undefined;
    if (!active() || !root) { reply({ ok: false }); return undefined; }
    openEditor(typeof message.id === 'string' ? message.id : '').then(ok => reply({ ok: Boolean(ok) }), () => reply({ ok: false }));
    return true;
  });

  // RhythiaX.Exodus only says that Exodus is loaded in this tab. Whether it owns the page on screen is the
  // html.rhythiax-exodus mark (ON_CLASS), which other scripts read from the page themselves.
  return {};
})();
