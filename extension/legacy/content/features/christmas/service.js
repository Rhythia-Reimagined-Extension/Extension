// =============================================
// Reimagined for Rhythia — Classic at Christmas
// =============================================
// Classic's part of the Christmas event (seasonal/christmas/christmas.js does the rest), on Rhythia's own page:
// - The snow and the scene go behind the page: while the event runs Rhythia's page backgrounds step aside and the
//   page colour of the theme in use (--rhythiax-page-bg, legacy/core/theme.js) is the window's own, as with an own
//   theme's picture (shared/classic-themes.js). Click bursts go over the page.
// - The garland hangs under Rhythia's fixed top bar; the content column is that of the bar's row (1160 px wide).
// - Decorations: Rhythia's avatars clip what leaves them and React owns them, so each player's decoration is held over
//   the avatar in a layer at the end of Rhythia's page (seasonal/christmas/pins.js): every square avatar from 28 px (the profile's, Home's,
//   a clan's, a map's, the friends page). The leaderboard shows banners, not avatars, and gets none; the bar's own and
//   a collection's owner are too small for one.
// - Supporters: on Rhythia's leaderboard, each supporter's banner and heart in their own Christmas mix
//   (seasonal/christmas/badges.js), the same as in Exodus.
// Stays idle while Exodus shows the page (RhythiaX.ClassicIdle).

var RhythiaX = RhythiaX || {};

(function () {
  'use strict';

  if (RhythiaX.ClassicChristmas) return;
  const html = document.documentElement;
  const SEASON_ATTR = 'data-rhythiax-season';

  // Rhythia's fixed top bar and its inner row (the content column).
  // Kept while it is on the page.
  let barEl = null;
  const bar = () => (barEl?.isConnected ? barEl : (barEl = [...document.querySelectorAll('#root div.fixed.top-0.left-0.w-full')].find(d => d.getBoundingClientRect().height <= 80) || null));
  // The bar's row holds the logo, the links and the account; it is as wide as the content column (max-w-[…]).
  function column() {
    const row = [...(bar()?.children || [])].find(c => /max-w-\[/.test(c.getAttribute('class') || ''));
    if (!row) return null;
    const r = row.getBoundingClientRect(), s = getComputedStyle(row);
    return { left: r.left + (parseFloat(s.paddingLeft) || 0), right: r.right - (parseFloat(s.paddingRight) || 0) };
  }
  const pageColour = () => RhythiaX.Colour.parseColour(getComputedStyle(html).getPropertyValue('--rhythiax-page-bg')) || '#120b1c';
  const showing = () => !RhythiaX.exodusShowing() && !RhythiaX.ClassicIdle.isSuspended() && Boolean(document.body);

  // Square avatars of players (Rhythia names their files user-avatar-…), from 28 to 220 px.
  // Whose: the player a link around it leads to; else the one player its row links to (Home's Top 3 players, a clan's
  // members, the friends page: there only the name is a link), looking a few levels up and stopping where more than
  // one player is linked; else the profile on screen. A supporter (verified in Rhythia's profile answer, which
  // Classic already keeps for the profile it draws: legacy/core/api.js) wears the gold version; nothing is asked for
  // here, so a player whose profile is not kept wears the plain one.
  const playerOf = href => /\/player\/(\d+)/.exec(href || '')?.[1] || '';
  function idOf(img) {
    const own = playerOf(img.closest('a[href^="/player/"]')?.getAttribute('href'));
    if (own) return own;
    for (let el = img.parentElement, up = 0; el && el.id !== 'root' && up < 5; el = el.parentElement, up++) {
      const ids = new Set([...el.querySelectorAll('a[href^="/player/"]')].map(a => playerOf(a.getAttribute('href'))).filter(Boolean));
      if (ids.size === 1) return [...ids][0];
      if (ids.size > 1) break;
    }
    return playerOf(location.pathname);
  }
  function avatars() {
    return [...document.querySelectorAll('#root img[src*="user-avatar"]')].filter(img => {
      // The bar stays in the window, so a decoration placed on the page would leave its avatars.
      if (bar()?.contains(img)) return false;
      const r = img.getBoundingClientRect();
      return r.width >= 28 && r.width <= 220 && Math.abs(r.width - r.height) < 3;
    }).map(img => {
      const id = idOf(img);
      return { el: img.parentElement?.matches('span.overflow-hidden') ? img.parentElement : img, id, rich: RhythiaX.getCachedUserProfile(id)?.verified === true };
    });
  }

  // Rhythia's page backgrounds step aside, as for an own theme's picture (the same elements).
  // The footer steps aside too, keeping only its top line (as Exodus' Lines footer): its band, its blur and Rhythia's
  // checker fade would cover the scenery standing at the bottom of the window. #root#root outweighs the footer's
  // own rules (styles/bridge/native-final.css, themes/white/theme.css).
  const CSS = `html[${SEASON_ATTR}]:not([data-rhythiax-own-bg]){background:var(--rhythiax-page-bg)!important}
${RhythiaX.ClassicThemes.pageAside(`html[${SEASON_ATTR}]`)}
html[${SEASON_ATTR}] body[data-rhythiax-theme] #root#root :is(footer, footer > div){background-color:transparent!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
html[${SEASON_ATTR}] #root footer > div > svg{display:none!important}`;

  // A supporter's row on Rhythia's leaderboard: the grid row holding the banner picture, the heart and the player's link.
  // Each slot's rows carry their banner and icon as custom properties; Rhythia's own are pushed out of their boxes.
  let supporterCss = '';
  function supporters() {
    if (supporterCss) return supporterCss;
    const B = RhythiaX.ChristmasBadges, u = RhythiaX.ChristmasArt.url;
    const row = n => `#root div.grid.rounded-lg:has(${RhythiaX.ChristmasDecor.slotLinks(n)})`;
    supporterCss = B.slotGroups().map((slots, v) => `:is(${slots.map(row).join(',')}){--xm-sb:${u(B.banner(v))};--xm-sh:${u(B.icon(v))}}`).join('\n')
      + '\n#root div.grid.rounded-lg > picture > img[src*="supporterbg"]{object-position:-9999px 0;background:linear-gradient(90deg,rgba(20,21,22,.55),rgba(20,21,22,0) 45%),var(--xm-sb) 0 center/auto 100% repeat-x,linear-gradient(90deg,#141516 10%,#2a1440 50%,#4d2276)}'
      + '\n#root div.grid.rounded-lg > img[src*="supporterheart"]{object-position:-9999px 0;background:var(--xm-sh) center/contain no-repeat}';
    return supporterCss;
  }

  function start() {
    const xm = RhythiaX.Christmas.start({
      back: () => document.body, front: () => document.body, styles: () => document.head || html,
      showing, light: () => RhythiaX.Colour.lum(pageColour()) > 0.3, page: pageColour, column, bar,
      css: live => CSS + (live.supporters ? `\n${supporters()}` : ''),
      // The bar and the content share one parent, so the bar covers the decorations scrolled under it.
      pins: { find: avatars, page: () => bar()?.parentElement },
      theme: { model: RhythiaX.ClassicThemes, name: 'classic' },
      // The companion comes and goes with the event (content/features/companion/service.js).
      onLive: live => { html.toggleAttribute(SEASON_ATTR, Boolean(live)); RhythiaX.ClassicCompanion.sync(); },
    });
    RhythiaX.ClassicChristmas = xm;
    RhythiaX.ClassicIdle.onSuspend(() => xm.refresh());
    RhythiaX.ClassicIdle.onResume(() => xm.refresh());
    // Another page (Mixed picks another scene): content/bootstrap/route-observer.js calls xm.page(), and after each
    // batch of page changes mutated(): Rhythia draws its top bar, and the row in it, after the page starts (drawn
    // again once it is there), and avatars come and go.
    let row = false;
    xm.mutated = () => { if (!row && column()) { row = true; xm.refresh(); } else xm.avatars(); };
    // The theme in use changes the page colour.
    new MutationObserver(() => xm.refresh()).observe(html, { attributes: true, attributeFilter: ['style', 'data-rhythiax-own-bg'] });
  }

  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start, { once: true });
})();
