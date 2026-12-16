# Exodus

Exodus is the experimental redesign of rhythia.com. It is switched on in the popup (Exodus, off by
default). Everything it needs lives in this folder, apart from these files in `../shared/`:

- `shared/net.js`: shared request limits for Rhythia's API and the VPS, across tabs.
- `shared/consent.js`: the rule for the player's online-history choice (`RhythiaX.Consent`), the same one Legacy,
  the popup and the background ask.
- `shared/rhythia-session.js`: who is signed in to Rhythia, read the same way as in Legacy.
- `shared/grades.js`: the grade letter of a score, the same rule as in Legacy.
- `shared/game-terms.js`: Rhythia's title rule and the names of map types, the same as in Legacy.
- `shared/app-icon.js`: the extension's icon, for the Creator of Reimagined badge and the logo Easter egg.
- `shared/settings/schema.js`: every popup setting, shared with the popup.
- `shared/colour.js`: the colour maths, background checks and placing that own themes are built from, shared
  with Legacy and the popup.
- `shared/uploads.js`: the last pictures and videos uploaded in either theme editor, shared with Legacy.
- `shared/exodus-themes.js`: own themes, shared with the popup that lists them.
- `shared/map-kinds-basic.js`: map types without online history, worked out in the browser, the same as in Legacy.
- `shared/vps-client.js`: the history service's map and comparison requests, shared with Legacy.
- `shared/releases.js`: this extension's release notes.
- `shared/notices.js`: the notification stack in the bottom-right corner, in Exodus' colours from `core/notice-skin.js`.
- `shared/community-consent.js`: the online-history choice card. Exodus redraws the page after a choice.

It does not use anything in `../legacy/`, so Legacy can change without touching Exodus, and the other way round.
See `../README.md` for how the three folders fit together.

## Where Exodus ends

While Exodus is on, a tab loads only Exodus and Classic's pre-paint group (`legacyStart`: tokens, anti-flicker CSS and the early changelog script, `changelog-early.js`, which also gives Rhythia's own profile sections back when Classic does not replace them in time), so a page Exodus gives to Legacy is covered from the first frame; under Exodus its rules on Rhythia's page do nothing (`html:not(.rhythiax-exodus)`). The rest of Legacy is not loaded (`../engines.js`).
While Exodus shows a page, it puts the class `rhythiax-exodus` on `<html>`, and Rhythia's own page keeps
running underneath, unseen.

The looks share only this contract (see `../README.md`): the class `rhythiax-exodus` on `<html>`, the theme
mark `data-rhythiax-exodus-theme` on `<html>` (the shared notices follow it), and the message
`rhythiax-page-free`. Legacy reads the class itself and never calls into `RhythiaX.Exodus`.

On a profile, Rhythia's page is not moved along when Exodus changes the address, because it would load the
same profile a second time. It catches up when one of its own parts is needed: a native button, Settings,
"Show Rhythia's page", Back or Forward, leaving the profiles, or the page going back to Rhythia
(`catchUp()` in `core/shell.js`). Every other page keeps Rhythia's page at the address, since it uses
Rhythia's player or buttons.

When Exodus does not take a page (Rhythia's own page, a page switched off in the popup, or Exodus switched
off), it sends `rhythiax-page-free` to the background (again after a failed hand-off, until the background
confirms it), and the background adds Legacy to that tab.
Legacy then builds the page as on a fresh visit, and suspends whenever the class comes back.
Exodus never calls into the Legacy scripts.

## Loading

While Exodus is on, the background (`../engines.js`) registers Exodus at `document_start` instead of Legacy,
in this order:

| File | What it is |
|---|---|
| `boot.css` | Hides Rhythia's page before it paints and colours the page while Exodus starts. |
| `../shared/net.js` | `RhythiaX.Net.fetch`. Shared request limits for Rhythia's API and the VPS, across tabs. A caller that would rather fail than wait passes `maxWait` (ms); the request then fails with an error named `MaxWaitError` (with `retryAt`, when the limit says when it frees up). |
| `../shared/consent.js` | `RhythiaX.Consent`. Whether the player allowed online history and profile visit reports. |
| `../shared/rhythia-session.js` | `RhythiaX.RhythiaSession`. Who is signed in to Rhythia (`core/data.js` sends it). |
| `../shared/grades.js` | `RhythiaX.Grades`. A score's grade letter: Rhythia's own when it sent one, otherwise from the accuracy. |
| `../shared/game-terms.js` | `RhythiaX.GameTerms`. Rhythia's title rule and the names and tips of map types, the same in both looks. |
| `../shared/app-icon.js` | `RhythiaX.APP_ICON`. The extension's icon as a data URL, for the Creator of Reimagined badge and the logo Easter egg. |
| `../shared/settings/schema.js` | `RhythiaX.SettingsSchema`. Every popup setting, where it is saved and which look uses it. |
| `../shared/colour.js` | `RhythiaX.Colour`. Colour maths, the check a saved background must pass, background placing, and reading a file picked in the theme editor and asking there before a step that cannot be undone. |
| `../shared/uploads.js` | `RhythiaX.Uploads`. The last 6 pictures, GIFs and videos uploaded in either theme editor. |
| `../shared/theme-pictures.js` | `RhythiaX.ThemePictures`. Background pictures that come with the extension, drawn in code, shared with Classic; `exodus-themes.js` lists them among its built-in pictures. |
| `../shared/exodus-themes.js` | `RhythiaX.ExodusThemes`. Own themes: presets, the colours worked out from a theme, what may be saved. |
| `../companions/*.js` | `RhythiaX.Companion`, `RhythiaX.Pets`, `RhythiaX.PetSounds`. The companion beside the profile's avatar, the same files Classic loads (see `../companions/README.md`). |
| `core/assets.js` | Base CSS, icon sprite and title art from the approved design. Generated by `tools/exodus-assets/export.py` in the development repository: change the files there and run it again, never edit this file by hand. |
| `../shared/map-kinds-basic.js` | `RhythiaX.MapKindsBasic`. Map types without online history: worked out in this browser from the notes of Rhythia's map files, only when the player turned it on in the popup. |
| `../shared/vps-client.js` | `RhythiaX.VpsClient`. The history service's map and comparison requests both looks make: map types, how a map plays, compare, the maps near a rank and Reimagined Search. |
| `../shared/visit-report.js` | `RhythiaX.reportVpsPlayerVisit`. With Report profile visits on, the profile tells the history service which player was opened, at most once an hour each; both looks share it. |
| `core/data.js` | `RhythiaX.ExodusData`. Every request to Rhythia and the VPS, and the saved copies pages paint from. |
| `core/kit.js` | `RhythiaX.ExodusKit`. Shared helpers, `morph()`, the page registry, Add to collection (`pickCollection`) and Select for several maps (`selector`, map list and collection pages). |
| `core/markdown.js` | The small Markdown renderer used by the wiki, the changelog, bios and clan descriptions. Without `opts.href` (everywhere but the wiki), a link with no scheme that does not start with `/` or `#` is shown as its text. |
| `../shared/releases.js` | `RhythiaX.Releases`. This extension's release notes, through the background (see `../README.md`). |
| `pages/*.js` | One file per page, plus the profile's part files and its CSS (see below). |
| `core/notice-skin.js` | `RhythiaX.NoticeSkins.exodus`. Exodus' colours for the shared notices, a copy of `core/assets.js`' theme colours. |
| `../shared/notices.js` | `RhythiaX.Notices`. The notification stack in the bottom-right corner. |
| `../shared/community-consent.js` | `RhythiaX.CommunityConsentNotice`. The online-history choice card. |
| `core/theme-editor.js` | `RhythiaX.ExodusThemeEditor`. The theme editor the popup opens on the page (see Own themes). |
| `core/account.js` | `RhythiaX.ExodusAccount`. The Settings window that the header's account menu opens. It saves with Rhythia's own request; image uploads, buying a name change and login changes open Rhythia's window. |
| `core/routes.js` | `RhythiaX.ExodusRoutes`. Which page shows at which address (`routeKey()`, `viewKey()`) and which "Pages Exodus takes over" entry it belongs to (`pageGroup()`). No state, so it runs in a test as it is. |
| `core/own-theme.js` | `RhythiaX.ExodusOwnTheme`. The CSS an own theme adds to the page (`css()`, `pictureCss()`), and the shell's part of own themes: the theme in use, its background picture or video, and the theme editor's hand-off with saving and removing. |
| `core/dock.js` | `RhythiaX.ExodusDock`. Lays Rhythia's own player (map preview, score replay) over a slot of the Exodus page once it is ready, and shows its loading steps there until then. |
| `core/flair.js` | `RhythiaX.ExodusFlair`. Motion that belongs to no page: the 67, 69 and 420 Easter eggs and the logo swap (popup switch Easter eggs), and the supporter hearts beating. Started by `core/shell.js`. |
| `../seasonal/season.js`, `../seasonal/christmas/*.js` | The seasonal events (`RhythiaX.Season`, `RhythiaX.Christmas` and its parts): the files Classic loads too, but without `pins.js` (Classic only). See `../seasonal/README.md`. |
| `core/season.js` | `RhythiaX.ExodusSeason`. Exodus' part of a seasonal event: where the snow, the background and the garland go, the page colour, each player's decoration drawn with CSS on Exodus' own avatars (the profile's moving), snow on the panels in Floating and on the lines in Lines, the Title panel in candy-cane stripes. While the event runs `.exo` is see-through and its colour is a layer at the back (`html.rhythiax-exodus-season`, `boot.css`); the companion shows only then (`core/shell.js`). Started by `core/shell.js`. |
| `core/notify.js` | `RhythiaX.ExodusNotify`. The header's bell for a signed-in player: Rhythia's notifications, clan invites answered there, Mark as read. Started by `core/shell.js`. |
| `core/shell.js` | `RhythiaX.Exodus`. The header (navigation, the pages menu on a narrow screen, search, the account menu), the footer on every page, and the page shown at each address. |

`core/bridge.js` runs in the page's own world (`"world": "MAIN"`) at `document_idle`. It reaches
Rhythia's map preview and score replay for the speed and seek controls: the map page's preview speeds
(`PREVIEW_SPEEDS` in `core/kit.js`: 0.25×, 0.5× and the game's speed mods) and the score page's replay speeds
(`REPLAY_SPEEDS`: 1×, 0.75×, 0.5× of the speed the play was set at).
It also keeps the page where Exodus scrolled it: Rhythia's router scrolls after each of its navigations, so for a
few seconds after an Exodus navigation (the `data-rhythiax-exodus-nav` stamp `core/shell.js` sets on `<html>`)
Rhythia's `window.scrollTo` calls are left out. On Back and Forward `core/shell.js` returns to the place it kept
for that history entry (`keepPlace`, `goToPlace`: it waits up to 4 s for the page to be tall enough, and anything
the player does ends the wait) and stamps again; an entry with no place kept loses the stamp and is left to Rhythia.

Rhythia's events on Home (`events()` in `pages/home.js`): an event Rhythia runs without a place on its site is
one entry in `NOTED_EVENTS` with its last moment; delete the entry once that has passed. None shows when the
popup's "Rhythia events on Home" (`exodus.events`) is off or the player hid that event
(`rhythiax_exodus_events_hidden` in localStorage).

## Pages

| File | Addresses |
|---|---|
| `pages/home.js` | `/` |
| `pages/profile.js` | `/player/:id`, `/player/:id/scores` |
| `pages/profile-hero.js` | The profile's top and intro: hero, About and its editor, showcase, friends; the intro draws the Title panel. |
| `pages/profile-title.js` | The profile's Title panel beside About: the title, what the next one or Grandmaster needs, and the way there in the popup's Title look (Road, Ring or Track). |
| `pages/profile-stats.js` | The profile's Progress and Rankings panes and the activity calendar. |
| `pages/profile-playstyle.js` | The profile's Playstyle pane (the Lock top's skills against the players ranked near it, from the history service; without it, the map types of the top 100) and what Progress shows under Activity: momentum and its status guide, the 14-day figures, Month in review, In your game. |
| `pages/profile-scores.js` | The profile's score lists, their search, filters and menu, and the Scores page's chart. |
| `pages/profile-tabs.js` | The profile's Maps, Skins and Inventory tabs (the owner equips items and tints a name colour there). |
| `pages/profile-style.js` | The profile's CSS, loaded right after the part files. |
| `pages/compare.js` | The profile's Compare window, with its own CSS. |
| `pages/board.js` | `/leaderboards`, `/leaderboards/:country` |
| `pages/score.js` | `/score/:id` |
| `pages/map.js` | `/maps/:id` |
| `pages/maps.js` | `/maps`: All maps, Reimagined Search (`?view=type`) and Near your rank (`?view=near`) |
| `pages/skins.js` | `/skins` |
| `pages/clans.js` | `/clans`, `/clans/:id` |
| `pages/collections.js` | `/collections`, `/collections/own`, `/collections/:id` |
| `pages/wiki.js` | `/wiki` |
| `pages/changelog.js` | `/changelog` and its streams |
| `pages/support.js` | `/support`. Payment stays in Rhythia's own dialog, and `?paynet=` returns stay with Rhythia. |
| `pages/titles.js` | `/titles`: Rhythia's titles and the signed-in player's way to the next one (rule in `shared/game-terms.js`). |
| `pages/credits.js` | `/credits` and `/maps/teamranked`: Rhythia's staff badge lists (`getBadgedUsers`). |
| `pages/criteria.js` | `/maps/criteria`: the criteria Markdown read from Rhythia's page code (`criteriaMarkdown`, through `ExodusKit.rhythiaCode`). |

Pages come in two kinds. Most register a view in the `ExodusKit.page` registry (`K().page('name', view, css)`),
and `core/shell.js` mounts the view (from `RhythiaX.ExodusPages`) for the key `viewKey()` (`core/routes.js`)
gives. The profile, Home and the leaderboards are older and set their own globals, which `core/shell.js` calls
directly: `RhythiaX.ExodusApp` (profile), `RhythiaX.ExodusHome` and `RhythiaX.ExodusBoard`; `RhythiaX.ExodusCompare`
is the profile's Compare window, which the profile calls. These four bring their CSS to the shell as the global's
`.css` (the profile's is set by `pages/profile-style.js`).

The profile is split over seven files. `pages/profile.js` keeps the data, the view state, the rendering, the
actions and the events; the six part files (`profile-hero.js`, `profile-title.js`, `profile-stats.js`,
`profile-playstyle.js`, `profile-scores.js`, `profile-tabs.js`) each register a factory on `RhythiaX.ExodusProfileParts` and are loaded right after it.
`profile.js` calls each factory at mount with one context object (the Title part first, since the hero's intro
draws it) and draws what it returns; values that change after mount (such as the history) are getters on that
object. Only the profile uses `ExodusProfileParts`; the shell never calls it.

### Adding a page

1. Write the view as `function view(host, ctx)`. It returns `{state, idle, relayout, page, destroy}`.
2. Register it with `K().page('name', view, css)`.
3. Give it an address in `viewKey()` in `core/routes.js`.
4. Add it to `PAGES` in `../shared/settings/schema.js` (the popup's "Pages Exodus takes over"). A page shows
   only when its entry is in the player's pages list; for sub-addresses (like `/clans/:id`), map their keys to
   the entry in `pageGroup()` in `core/routes.js`. A player who already saved a pages list keeps it as saved, so
   the new page stays off for them unless a migration adds it.
5. Add the file to the `exodus` group in `../engines.js`. A page split into parts lists its part files right
   after the page file, as the profile does.

## Own themes

Besides Reimagined, Dark and White, a player can make their own themes. In the popup (Appearance, with Exodus
on), the theme groups Built-in, Christmas (while it runs) and Yours show one at a time, and Yours lists them;
"New theme" and a theme's pencil ask the tab in front (`rhythiax-theme-editor`) to open `core/theme-editor.js` on
the page Exodus shows.

- A theme is a few choices (background colour or gradient, accent, contrast, style) and anything set by hand.
  `shared/exodus-themes.js` works every other value out from those ("Auto"), with a minimum contrast (text 7:1, other
  text and text on buttons 4.5:1, the accent 3:1), checked on every colour of a gradient. Basic and Advanced
  edit the same theme: changing a value sets it, and its Auto button gives it back; the editor says what each
  Auto value is worked out from.
- "Keep everything readable" (`fit`, on by default): colours set by hand are moved just far enough to reach
  those minimums, and the editor shows what was picked and what is used. Off, they are used exactly, and
  hard-to-read ones are marked with a Fix.
- The editor's panel is updated in place with `ExodusKit.morph`, so a field being typed in or a slider being
  dragged is never redrawn.
- The theme's CSS (`core/own-theme.js`) goes in `<style id="owntheme">`, after Exodus' own styles. It sets the same tokens the
  built-in themes use (`--page`, `--panel`, `--text`, `--accent`, `--rule`…) and, for parts that have no token
  yet (top bar, banner, glass plates, buttons), rules over Exodus' own.
- Saved values end up in CSS, so `ExodusThemes.normalize` keeps only known keys, six-digit colours, numbers
  in range and known choices. A background is kept only as a `data:` URL of a PNG, JPEG, WebP or GIF
  (up to 8 MB) or an MP4 or WebM video (up to 20 MB).
- A video background is a `<video class="ownbg">` at the start of `.exo`. It is muted unless the theme turns
  sound on, and any other change to `muted` is undone. With sound on, only the tab in front plays it, after the
  first click on the page; hidden tabs pause it, and so does reduced motion.
- An uploaded picture or video can be placed (`bgFit`, `bgZoom`, `bgX`, `bgY`, `bgRot`, `bgFlip`): its layer
  is sized in shares of the screen, never `vw`/`vh` (the editor's zoomed page would shrink those), and turned
  layers grow by `--own-ar` (height / width, set by `core/own-theme.js`) so they still cover the screen. Darkening is
  the layer's opacity, so a smaller or turned picture leaves no dark box. In the editor, "Move and resize on
  the page" puts a layer over the page: drag moves, the wheel resizes, Shift + wheel turns.
- An uploaded picture (or the video's frame) is read in 12 areas of the screen as it lies there (`bgZones`,
  the editor's `readPicture` and `ExodusThemes.zonesFrom`). With them, the darkening (`bgDim`) is Auto: just
  enough for text to read 7:1 on every area's average and 4.5:1 on its dark and light details (strokes,
  highlights; a blur (`bgBlur`) smooths those details into the area's colour, fully from 12px), and secondary text
  is kept readable on it too. Over a picture the tag plates (`glassA`,
  `glassBlur`) and panels (`panelClear`, `panelBlur`) are Auto as well: as see-through as text on them allows.
  "Colours from the picture" takes the page and the accent from it (`fromPicture`). "Set blur and darkening for
  readable text" fills in the picture's blur and darkening once (`readablePicture`): a blur from how busy the
  picture is, then the least darkening with which text reads 7:1 and needs no halo. They are then ordinary
  settings; nothing is changed on the picture after that.
  Text with no panel behind it (section headings, the score's hero, the profile's tabs) is checked on those areas
  too. Links are lifted until they read there, at most 40% of the way to white (`link`). On a picture too light or busy
  for the text (the darkening set low by hand, say), `bare` (0 to .9) gives it a soft halo of the glass colour
  hugging the letters (wider and lighter on headings; on a light theme only a tight edge, never a glow). It is set
  once on `.exo` and inherited, so text on every page has it, and taken off in everything that draws its own
  background (`OWN_BG` in `core/own-theme.js`: buttons, chips, menus, cards; `FLOAT_BG`: panels, only in Floating,
  as Lines draws them as outlines over the picture). A new part with its own background behind text joins that list.
  The picture itself always shows exactly as its settings say. Coloured text on it keeps its colour but lighter, at most 40%
  of the way to white: chips, and the climb, drop and miss colours, so an arrow or a number carries the colour while
  names stay in the text colour. No boxes are added. On a picture text already reads on, nothing is added.
- The popup and the theme editor wear the own theme's colours (`resolve().ui()`, worked out with "Keep everything
  readable" on): the popup those of the theme in use, redrawn when it or its colours change; the editor those of the
  theme it edits, as it is edited.
- Exodus' text can be in one of the fonts in `fonts/`: the popup's Font (`exodus.font`, whose options are the one list,
  `ExodusThemes.FONTS`) in any theme, and an own theme's `font` over it (`default` keeps the popup's); `applyLook` sets
  `--font` on `.exo`, so a changed font only restyles the page. Each font is a
  latin and a latin-ext file with its SIL Open Font License beside it. They come with the extension and are never
  loaded from the web: `core/own-theme.js` (`loadFont`) asks the background for the files (`rhythiax-font`, as a
  content script cannot read them without making them readable by the page too) and adds them to the page with
  `FontFace`, only once a theme in use or the editor needs them.
- Every line on Exodus' pages (borders and 1px separators) is `--rule-w` wide: 1px (`base.css`), and in Lines the
  popup's Line width (`exodus.lineWidth`): `applyLook` sets `data-lines` on `.exo` and `lines.css` turns it into
  `--rule-w`, so a change only restyles the page. A new line uses `var(--rule-w)` too. The snow lying on the lines
  (`core/season.js`) follows the same width.
- Panels can be see-through (`panelClear`, up to 20%) with blur behind (`panelBlur`, up to 20px). A hidden
  banner (`bannerMode` none, or others' with "mine") takes its space with it: the hero moves up under the bar.
- An uploaded picture is its own sheet (`<style id="ownpic">`, `--own-pic`), written only when it changes; the
  editor paints at most once a frame and `.exo[data-editing]` turns fades off, so dragging stays smooth.
- Storage: `rhythiaxExodusThemes` (the list, no pictures), `rhythiaxExodusCustomTheme` (the one in use, `''`
  for a built-in theme) and `rhythiaxExodusThemeImg:<id>` (a theme's picture, written only when saved).
  Choosing a built-in theme in the popup clears the own one.
- The page colour is mirrored in page storage (`rhythiax_exodus_page`) and reaches `boot.css` as
  `--rhythiax-exodus-page`, so the first paint already has it.

## Rules every page follows

- **Paint at once, then refresh.** A page paints its saved copy at once, then the fresh answer. Later
  updates go through `morph()` where they can, rather than a fresh `innerHTML`. That way nothing jumps,
  flashes or plays its entrance again. Two places still redraw: Home's quiet refresh mounts it again (keeping
  the playing video), and the changelog's `refresh()` sets its body and side panel anew.
- **Pay with Rhythia.** Sign-in, sign-out (through Rhythia's account menu), uploads, payments, login changes, Cookie Settings, and editing or deleting a clan open Rhythia's own dialogs
  (`ctx.clickNative` or `data-native-click`). The Settings window (`core/account.js`) saves the rest itself and hands these over.
- **Use the shared limiter.** All requests to Rhythia's API and the VPS go through `shared/net.js` (player history goes on from there to the background, `background/vps-access.js`). How a map plays comes from the VPS (`mapStyles`, `mapPlays` in `core/data.js`, through `shared/vps-client.js`); without online history, only the popup's "Map types without online history" reads Rhythia's map files, their notes only (`shared/map-kinds-basic.js`). The Home video is a plain `<video>` from Rhythia's static host and is not capped. The limits:
  - Rhythia: 16 a second.
  - VPS: within the gateway's per-address limits.
  - A request that is no use after a while passes `maxWait`, so a paused limit fails it at once instead of
    holding the page: a profile's history waits at most 20 s (`HIST_WAIT` in `core/data.js`), as do the leaderboard's
    histories (`BOARD_WAIT`).
- **Follow the popup.** `core/shell.js` puts the switches Exodus honours in `RhythiaX.ExodusPrefs`
  (`modules` shared with the Legacy look, `exodus` for its own options) and rebuilds the page when they change.
  A new setting is one entry in `shared/settings/schema.js`, then a read of `RhythiaX.ExodusPrefs` where it applies.
- **Ask for consent.** Community history is only fetched after the player's consent, read through
  `RhythiaX.Consent` (`shared/consent.js`), the same rule Legacy, the popup and the background use.
