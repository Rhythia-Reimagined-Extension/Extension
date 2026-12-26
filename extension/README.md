# Extension layout

Reimagined for Rhythia has two looks, chosen in the popup. Each has its own folder.

| Folder | What it is |
|---|---|
| `exodus/` | Exodus, the experimental redesign. It replaces Rhythia's page with its own, built from Rhythia's API. See `exodus/README.md`. |
| `legacy/` | Classic (folder name: legacy); users see it as Classic in the popup and changelog. It adds to Rhythia's own page, so new things on rhythia.com still show. |
| `shared/` | Files used by more than one of: Exodus, Legacy, the background worker and the popup. |
| `seasonal/` | Seasonal events such as Christmas, loaded by both looks and the popup; each look starts them on its page. See `seasonal/README.md`. |
| `background/` | Files only the background worker loads (see below). |
| `companions/` | The companion beside a profile's avatar (Lacuna, the cat, the Rhythia Cube), one folder each, shown while a seasonal event runs. Exodus, Legacy and the popup load it. See `companions/README.md`. |
| `popup/` | The toolbar popup. |
| `background.js` | The background worker: the history settings and community choices (`background/storage-mutation-authority.js`), data migrations, the daily retention sweep, registering the active look (`engines.js`), release notes, player-history requests with this installation's key (`background/vps-access.js`), the link with the Atlas app (`background/atlas-bridge.js`), handing a page to Legacy (`rhythiax-page-free`) and theme CSS. |
| `engines.js` | Which scripts each look loads. The background registers only the active look's (see below). |

## Rules

- `exodus/` and `legacy/` never use each other's files or globals. Both may use `shared/`. One thing is not a
  use: the background loads Classic's pre-paint group (`legacyStart`) under Exodus too (see Loading).
- `shared/` uses neither `exodus/` nor `legacy/`, and neither does `companions/`.
- A file goes in `shared/` only when two of the above really load it. Otherwise it belongs to its look, or to
  `background/` when only the background loads it.
- The looks know of each other only through this contract:
  - `html.rhythiax-exodus`: Exodus shows the page. Only Exodus sets it (`exodus/core/shell.js`); the class itself
    is the signal. Legacy normally reads it through its own helper, `RhythiaX.exodusShowing()`
    (`legacy/core/state.js`). Only `legacy/core/bridges/page-api-tap.js` reads the class directly: it runs in the
    page's own world and cannot see Legacy's globals.
  - `html[data-rhythiax-exodus-theme]`: the Exodus theme on screen, which the shared notices follow.
  - The message `rhythiax-page-free`: Exodus does not take this page, and the background adds Legacy to the tab.
- While Exodus shows a page, Legacy suspends: it follows no route and builds nothing, takes down what it drew
  over the page, and gives Rhythia's own profile sections back (`data-rhythiax-scores-released` and
  `data-rhythiax-stats-released` on `<html>`). When the class goes, it resumes with one pass over the page.
  Legacy's features follow through `RhythiaX.ClassicIdle` (`isSuspended()`, `onSuspend(fn)`, `onResume(fn)`,
  `legacy/core/state.js`).

## What is in `shared/`

| File | Loaded by |
|---|---|
| `net.js` | Exodus, Legacy. Request limits for Rhythia's API and the VPS, across tabs. |
| `releases.js` | Exodus, Legacy (changelog). Parses this extension's release notes, which the background reads. |
| `settings/schema.js` | Exodus, popup. Every popup setting. |
| `colour.js` | Exodus, Legacy, popup. `RhythiaX.Colour`: the colour maths both looks' own themes are built from (contrast, mixing, gradients), the check a saved background must pass, how a background picture or video is placed on the screen, and `readMedia()` and `ask()`, which both theme editors use to read a picked file and to ask before a step that cannot be undone. Loads before `exodus-themes.js` and `classic-themes.js`. |
| `theme-pictures.js` | Exodus, Legacy, popup. `RhythiaX.ThemePictures`: background pictures that come with the extension, drawn in code (the winter pictures of the Christmas themes), for own themes in both looks: Exodus' built-in pictures (`exodus-themes.js` SAMPLES) and a Classic theme's `bg.sample`. Loads before `exodus-themes.js` and `classic-themes.js`. |
| `uploads.js` | Exodus, Legacy. `RhythiaX.Uploads`: the last 6 background pictures, GIFs and videos uploaded in either theme editor, kept so a new upload does not lose the one before. Saved as `rhythiaxUploads` (the list, with small thumbnails) and `rhythiaxUpload:<id>` (each file). A theme keeps its own copy of its background, so the list never changes a theme. Loads after `colour.js`. |
| `exodus-themes.js` | Exodus, popup. `RhythiaX.ExodusThemes`: own Exodus themes, with their presets, the colours worked out from a theme, and what may be saved. The popup lists and previews them; the CSS a theme adds to Exodus' page is `exodus/core/own-theme.js`. |
| `classic-themes.js` | Legacy, popup. Own Classic themes, kept simple: background, accent, panels and text, contrast, the profile banner and a background picture, GIF or video. Saved as `rhythiaxClassicThemes`, `rhythiaxClassicCustomTheme` and `rhythiaxClassicThemeImg:<id>`; each theme keeps its `base` (dark or white), which `engines.js` reads to load that stylesheet. Classic paints it in `legacy/core/theme.js` and edits it in `legacy/core/theme-editor.js`. |
| `notices.js` | Exodus, Legacy. The notification stack in the bottom-right corner, drawn in the look and theme on screen. Each look brings its colours as a skin, loaded right before it (`legacy/core/notice-skin.js`, `exodus/core/notice-skin.js`); without one the cards use plain system colours. |
| `community-consent.js` | Exodus, Legacy. The online-history choice card (a notice); each look refreshes its history after a choice (`onChoice`). |
| `consent.js` | Exodus, Legacy, popup, background. The one rule for the player's online-history choice (`RhythiaX.Consent`): whether history requests and profile visit reports are allowed. |
| `format.js` | Exodus, Legacy, popup. `RhythiaX.escapeHtml` and `RhythiaX.formatFixed`: text made safe for markup, and numbers with thousands commas. |
| `map-kinds-basic.js` | Exodus, Legacy. `RhythiaX.MapKindsBasic`: map types without online history, for players who turned on "Map types without online history" in the popup (`rhythiaxMapKindsOffline`). Reads only the notes of Rhythia's map files (Range requests, never the audio), two maps at once and a new one every 400 ms, and names a map Jumps, Streams or Varied, plus Quantum, by the public 1.4.0 rules (55% of the notes and a 25-point lead; uneven parts are Varied, since only the history service tells Techs). Kept in Rhythia's site storage as `rhythiax_map_kinds_basic`, apart from the service's types, and always shown as approximate. |
| `vps-client.js` | Exodus, Legacy. `RhythiaX.VpsClient`: the history service's map and comparison requests both looks make, each sent with the look's own request function (`RhythiaX.Net.fetch`) and signal: map types and, for Exodus' first profile visit, map cards in requests of up to 100 keys (`kinds`, `cards`), the saved map types both looks read and write in Rhythia's site storage as `rhythiax_exodus_styles5` (a year, a day for a map not read yet, the newest 800), compare, near maps, skills (`insight`), a player's plays of one day (`dayPlays`), map plays and Reimagined Search (`searchTypes`, `search`; `answer()` names why the service refused: busy, key or status). Each look keeps its own consent check, memo and wording around it. |
| `visit-report.js` | Exodus, Legacy. `RhythiaX.reportVpsPlayerVisit`: with Report profile visits on, the opened player's public ID goes to the history service, at most once an hour each. |
| `collection-zip.js` | Exodus, Legacy. `RhythiaX.CollectionZip.download()`: Download all for a collection (Exodus' collection page, Classic's `legacy/content/features/collection-download/download.js`), or a list of maps (Exodus' Select). Every map file keeps its own extension (`.rhm` or `.sspm`, which Rhythia's game needs to read a dragged file) and is stored as it is in .zip parts of at most 1.5 GB, each saved as soon as it is full; requests go through `RhythiaX.Net.fetch`. |
| `atlas-link.js` | Exodus, Legacy. `RhythiaX.AtlasLink.href()`: the atlas:// link of Install in Atlas (popup switch `modules.atlasLinks`, off by default) on map and collection pages, which opens the Atlas desktop app (Exodus `pages/map.js`, `pages/collections.js`; Classic `legacy/content/features/atlas-link/button.js`). Only the public number goes in the link, and it needs no extension permission. Paired with Atlas (`background/atlas-bridge.js`), a click the player makes goes to Atlas over the background's connection instead. |
| `game-terms.js` | Exodus, Legacy. `RhythiaX.GameTerms`: Rhythia's title rule (the titles and the RP each starts at, the title for an RP and rank, the RP to the next one, how far along the way a player is, shown as a whole percent cut down so it never says 100% before the title) and the names and tips of map types, the skills and kinds of misses Playstyle shows, the kinds of movement on a map's share bar and the map's tags, with the whole percentages of that bar, so both looks say the same. Each look adds its own colours, short names and art. |
| `grades.js` | Exodus, Legacy. `RhythiaX.Grades`: the one rule for a score's grade letter. A letter Rhythia supplied is used as it is; otherwise it comes from the accuracy on Rhythia's scale (SS at 100% without a miss, S from 98%, A from 95%, B from 93%, C from 90%, D from 80%), and F below 80% or for a play marked as failed. Each look colours the letters in its own CSS. |
| `app-icon.js` | Exodus, Legacy. `RhythiaX.APP_ICON`: the extension's icon as a data URL (the page cannot load the extension's files), for the Creator of Reimagined badge and Exodus' logo Easter egg. |
| `rhythia-session.js` | Exodus, Legacy. `RhythiaX.RhythiaSession.token()`: who is signed in to Rhythia, read the same way in both looks. |
| `data/data-schema.js`, `data/data-migrations.js`, `data/data-repository.js` | Legacy, background. Saved player data and its migrations. The popup also loads the first two, for the history settings' defaults, the record key and settings files from older versions. |

## What is in `background/`

| File | What it is |
|---|---|
| `atlas-bridge.js` | The link with the Atlas desktop app: a WebSocket to `ws://127.0.0.1` (ports 47231 to 47233), paired once from the popup (Connect in its Atlas card, `rhythiax-atlas-pair`, then the code Atlas shows typed in the popup, `rhythiax-atlas-code`; an ECDH pairing key in `rhythiaxAtlasToken` that never goes over the link), then reconnected by itself while Install in Atlas is on: Atlas proves the key first with fresh numbers, then every message is sealed with AES-GCM. Carries Install in Atlas clicks from Rhythia tabs (`rhythiax-atlas-install`); the popup and tabs ask its state (`rhythiax-atlas-status`). Disconnect (`rhythiax-atlas-forget`) tells a connected Atlas to drop the pairing (`{t:'forget'}`). For Exodus: the player's best pass of each map from the game (`rhythiax-atlas-scores`, kept only in `chrome.storage.session` as `rhythiaxAtlasScores`, dropped when Scores from your game (`exodus.atlasScores`) is off or Atlas is disconnected), a map page's game state (`rhythiax-atlas-map`), which maps of a collection page are in the game (`rhythiax-atlas-have`), the player's own Near your rank for Atlas (`rhythiax-atlas-near`, the Rhythia sign-in when Atlas asks for it (`session-ask` from Atlas after Sign in with Reimagined there or to renew it; the session of an open rhythia.com tab read by `shared/rhythia-session.js`, or `session-missing`), from `pages/profile-scores.js`), the Atlas collections and adding a map to one (`rhythiax-atlas-collections`, `rhythiax-atlas-collect`). Requests carry a number (`rid`) Atlas' answer repeats. Needs no permission. |
| `vps-access.js` | Player-history requests to the VPS (the background end of `shared/net.js`'s history route) with this installation's access key (a random number the service issues), so the key never reaches the page. |
| `storage-mutation-authority.js` | The one writer of the history settings (`rhythiaxDataSettings`) and of Classic's saved profile history (`data-records-commit`, with a revision check so two tabs never overwrite each other's captures): the popup's settings patches (`data-settings-patch`) and the community choices (`local-only`, `hybrid-no-reports`, `cloud-no-reports`), one at a time. Choosing This device also removes the community history kept on this device. It also runs the retention sweep. |

App settings do not go through the background: the popup writes the look, theme, modules, options and popup
size itself, Legacy's score cards write their list or grid view (`scoreCards.playerView` in
`rhythiaxModuleOptions`, `legacy/content/features/score-cards/store.js`), and Legacy's first card, the choice of a look,
switches Exodus on as the popup does (`rhythiaxExodus`, `legacy/content/features/look-choice/notice.js`).

The retention sweep runs when the background starts, at most once a day (`rhythiaxRetentionSweepAt`), after the
data check and never while stored history is read-only. Each look prunes its own copies while it runs; the sweep
removes what the look that wrote a copy would no longer keep or show, also while that look is not in use:

- Legacy's history records (`rhythiaxData:entry:<id>`) not saved for longer than the 90 days kept.
- Exodus' saved home page and leaderboard (`rhythiaxExodusHome`, `rhythiaxExodusBoard`) older than 7 days.
- Legacy's community history copies past their use (`rhythiaxVpsHistoryCache:<id>` after 40 minutes,
  `rhythiax_ps_hist_<id>` after 15).
- While Exodus is off: Exodus' saved profiles and pages (`rhythiaxExodusSnap:`, `rhythiaxExodusPage:`, 7 days) and
  community history (`rhythiaxExodusHist:`, 3 days).
- The 1.1 visit report switch (`rhythiax_telemetry_enabled`), once the history settings hold its copy
  (`telemetryEnabled`, copied by the 1.1 update in `shared/data/data-migrations.js`, the only reader left).

## What is in `legacy/`

| Path | What it is |
|---|---|
| `main.js` | Classic's start, the last file of its group. |
| `core/` | Classic's base: its page state and idle switch (`state.js`), Rhythia API requests and caches (`api.js`), score objects (`scores.js`), map details (`beatmap-meta.js`), DOM helpers (`dom.js`, `dom-update.js`), dates (`time.js`), the built-in themes (`theme.js`, `themes/`), the own-theme editor (`theme-editor.js`, opened by the popup's message; it sets no global and closes without saving when Exodus takes the page) and the notice skin. |
| `core/data/` | The tab side of saved profile history, the online-history cache (`vps-history-cache.js`) and the history shown on Rhythia's profile cards (`data-profile-ui.js`). Tabs have no writer for the history settings and no bulk clear of records: those go through the background. |
| `core/bridges/` | See "Bridge" below. |
| `content/bootstrap/` | Start-up and page changes (`route-observer.js`, `lifecycle.js`, `route-context.js`), `cleanup.js` (takes down what Classic drew) and `changelog-early.js` (part of the pre-paint group). |
| `content/features/` | One folder per feature: score cards, statistics, playstyle, compare (`compare/view.js` also sets `RhythiaX.injectPlayerCompare`), title progression, friends, the country leaderboard, Reimagined Search (`map-search/`), the choice of a look (`look-choice/`), Download all (`collection-download/`), Install in Atlas (`atlas-link/`), Christmas (`christmas/`, Classic's part of `../seasonal/`) and the companion (`companion/`). |
| `content/features/score-cards/templates/` | One file per score-card style, named like its CSS in `styles/components/score-card/`: `variant-a.js` (A, "Big grade"), `variant-b.js` (B, "Square art"), `variant-c.js` (C, "Compact") and `variant-rows.js` (D "Rhythia row", E "Art behind", F "Table"). The stored values stay `variant_a` to `variant_f`. |
| `content/pages/` | Per page: an adapter that finds Rhythia's parts and a composition that puts the features on them (profile, changelog, score replay), or only a composition: `scores/` shows Classic's Scores list in place of Rhythia's on a player's scores page, and `map/` adds the map type and How this map plays to a map page (online history only). |
| `styles/` | Classic's CSS: `foundation/`, `components/`, `pages/`, `themes/` (one folder per built-in theme), `bridge/` (Rhythia's own markup), `easter-eggs/`, and `built/` (generated, see "Legacy CSS for Rhythia's own markup"). |

## Words used in the code

- **legacy** and **classic** name the same look. `legacy` is its folder and code name (the `engines.js` ids
  `legacy`, `legacy-start` and `legacy-tap`, the look keys in `shared/releases.js`); the popup's settings and CSS
  say `classic`; players see Classic. Neither means old or unused.
- **bridge** names four kinds of file:
  - Scripts that run in the page's own world (`"world": "MAIN"`): `exodus/core/bridge.js` (Rhythia's map
    preview, and Rhythia's scrolling after an Exodus navigation) and `legacy/core/bridges/page-api-tap.js` (passes on Rhythia's own answer for a player's pinned scores).
  - Thin facades over Classic's own functions: `legacy/core/bridges/rhythia-api-bridge.js`
    (`fetchPlayerScoreSets`, `fetchUserProfile`), `data-store-bridge.js` (`getRecord`) and `site-dom-bridge.js`
    (`query`, `queryAll`, `findOfficialStatsContainer`, `findHeaderRankArea`).
  - A messaging client: `legacy/core/bridges/runtime-bridge.js` (messages to the background).
  - The cache of the tapped answers: `legacy/core/bridges/page-api-bridge.js`.

  The CSS in `legacy/styles/bridge/` and `legacy/styles/themes/official-bridge.css` is none of these: it restyles
  Rhythia's own markup (see below).

## Loading

The manifests list no content scripts. `engines.js` holds the file lists and the background registers the
active look's scripts (`chrome.scripting`), so a Rhythia tab loads one look, plus Classic's pre-paint group:

- Under both looks: Classic's pre-paint group (`legacyStart`: `tokens.css`, `anti-flicker.css` and
  `changelog-early.js`), at `document_start`, so a page Exodus gives to Legacy is covered from the first frame.
  Under Exodus it changes nothing on screen: every rule of `anti-flicker.css` on Rhythia's own page is guarded
  by `html:not(.rhythiax-exodus)`.
- Exodus off: Legacy, at `document_idle`.
- Exodus on: Exodus, at `document_start`. When Exodus does not take a page, it asks the background
  (`rhythiax-page-free`) and Legacy is added to that tab only.
- Switching Exodus on adds it to open Rhythia tabs at once; switching it off hands each page to Legacy.

Legacy loads only the chosen theme's CSS (`THEME_CSS` in `engines.js`): every rule is checked against every
element on each style recalculation, even under another theme's name. A theme switched on in the popup is
added to open tabs at once.

A new content script goes into its group in `engines.js`, not into the manifests.

## Legacy CSS for Rhythia's own markup

`legacy/styles/bridge/native-*.css`, `legacy/styles/themes/`, `legacy/styles/foundation/base.css`,
`legacy/styles/pages/support.css` and `legacy/styles/pages/score-replay.css` restyle Rhythia's Tailwind markup and
select it by substring, e.g. `[class*="text-white"]`. A browser checks such a selector against every element on
every style recalculation, so the extension loads built copies from `legacy/styles/built/` instead, where the last
part of each selector lists Rhythia's exact classes (`.text-white, .text-white/60, …`).

- Edit the sources, never `built/`, then run `node tools/legacy-css/build.js`. The tests fail while `built/` is out of date.
- When Rhythia changes its markup, run `node tools/legacy-css/collect-classes.js` (it reads Rhythia's stylesheets and
  pages), then rebuild. A substring no Rhythia class contains is left out of the built copy until then;
  `node tools/legacy-css/build.js --check` lists the selectors it leaves out. A selector with an unpaired bracket
  or quote stops the build.
- `tools/` and the tests live in the development repository; the public repository has only the extension itself.
  The Firefox source package for review includes `tools/legacy-css/`, so `built/` can be rebuilt from it, and
  `tools/exodus-assets/`, which generates `exodus/core/assets.js`.
- The tests run with `node tests/run.js` (every suite once; `--fast` leaves out the suites that start a browser).
  Where a new test goes is at the top of that file.

## Release notes

`changelog.md` here is the extension's changelog; `../changelog.md` is a copy for the public repository (the tests
check they match). Each entry starts with front matter (`version`, `date`, `title`, `listed`). A `# Exodus` or
`# Classic` heading (`# Legacy` also works) inside an entry starts that look's part; notes before it belong to both.

The background (`background.js`, `rhythiax-releases`) gives both changelogs the packaged file and the online copy,
which wins for the same version. Loaded from a folder (a development install), the extension shows only the local
file, including entries marked `listed: draft`: edit `changelog.md`, reload the extension, and the changelog shows
the draft. A store or packaged install never shows drafts.

The online copy is `https://rhythia.shuriel.com/api/changelog` (`RELEASES_ONLINE` in `background.js`), read only
after the player allowed connections to the history server (Both or Community under "Where history comes from"
in the popup); otherwise the packaged file is
all there is. Publish it with `node tools/publish-changelog.js`: it uploads the changelog of a commit
(`--ref`, HEAD by default; a name that is both a branch and a tag must be written `refs/tags/…` or
`refs/heads/…`), only once the newest listed version is tagged (`--force` skips that check), and leaves draft
entries out. The server keeps at most 512 KB, and the gateway limits each address to a few requests a minute.

## Both browsers

`manifest.json` here is for Chromium. Firefox uses `../firefox/manifest.json` with the same files.
When a file the manifests name moves (background scripts, popup, icons), change both manifests. Background
scripts are listed twice, in the same order: `importScripts` at the top of `background.js` (Chrome's manifest
names only `background.js`) and `background.scripts` in `../firefox/manifest.json`, which ends with `background.js`.
