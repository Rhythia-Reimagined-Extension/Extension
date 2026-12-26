# Seasonal events

Events that run on their own dates every year, such as Christmas. Exodus, Classic and the popup load these files
(`../engines.js`, `../popup/popup.html`). They use neither `../exodus/` nor `../legacy/`: each look starts an event
on its page itself (`exodus/core/season.js`, `legacy/content/features/christmas/service.js`) and tells it where
things go on that look's page.

An event never changes the player's theme or settings. Outside its dates nothing of it is drawn, its popup section is
gone and the companion (`../companions/`) does not show; its settings stay saved for the next year. Pages load its
files from a week before it starts until it ends (`../engines.js` `SEASONAL`); only `season.js` always loads. A theme
the player made from one of its themes is an ordinary own theme and stays.

## Layout

| Path | What it is |
|---|---|
| `season.js` | `RhythiaX.Season`: the events and their dates (Christmas: 1 December to 6 January, local time), which one runs now, its settings with their defaults (`options()`), the decorations and backgrounds there are, and the preview. Loaded first. |
| `christmas/art.js` | `RhythiaX.ChristmasArt`: the scenery's drawings as SVG drawn in code (trees, baubles, presents, the star on a tree, bulbs, a snowflake, the picture of Exodus' Home card) and `url()`, which makes a drawing a CSS background that holds no quote. |
| `christmas/decor.js` | `RhythiaX.ChristmasDecor`: what avatars wear (Santa hat, elf hat, antlers, wreath, lights, snow, star, candy cane), each with a gold version for supporters and its idle motion, all in one frame around the avatar; and who wears what (`table()`, `pick()`). |
| `christmas/badges.js` | `RhythiaX.ChristmasBadges`: supporters' Christmas banners (six mixes of outlined stars, candy canes, presents, snowflakes, trees, baubles and hats, all along the row) and the mark that takes the heart's place (a Christmas thing outlined in the heart's pink), picked by the player's number. |
| `christmas/snow.js` | `RhythiaX.ChristmasSnow`: the falling snow, on one canvas behind the page, at four depths, with gusts; `christmas.js` makes it fainter over the content column. |
| `christmas/scene.js` | `RhythiaX.ChristmasScene`: the scenery beside the content column (forest, Christmas tree, presents, candy canes, falling stars), standing in a snow drift, and the garland under the top bar. Its motions (bulbs twinkling in three layers, trees swaying, a present hopping, glints on the snow) move whole drawings only, so the page is not drawn again for them. |
| `christmas/sparks.js` | `RhythiaX.ChristmasSparks`: the snowflakes or sparkles of a click. |
| `christmas/pins.js` | `RhythiaX.ChristmasPins`: decorations held over avatars that cannot wear one themselves (Classic, on Rhythia's own page). |
| `christmas/christmas.js` | `RhythiaX.Christmas.start(look)`: puts the event on a page: reads and follows the settings, checks the date at midnight, lays out the layers, picks the background of each page for Mixed (`page()`), shows the "effects are on" card once a season. What the look passes is described at its top. |
| `christmas/themes.js` | `RhythiaX.ChristmasThemes`: the three Christmas themes (Snowing, Snowing Gray, Snowing Dark), made in the popup or by the "effects are on" card's Try. |

The pictures of the Christmas themes are in `../shared/theme-pictures.js`, not here: a theme made from one keeps
using its picture after the event.

## Layers

- Behind the page's content: the snow and the background, in one fixed layer at `z-index: -1`. The look's page
  colour and an own theme's background lie under it (`z-index: -3` and `-2`), so the snow falls between the
  background and the content. Each look makes its page see-through while the event runs (Exodus: `.exo` and
  `html.rhythiax-exodus-season` in `exodus/boot.css`; Classic: `html[data-rhythiax-season]`).
- Over the page, taking no clicks: the click bursts. The held decorations are in the page itself, under its top bar.
- The garland hangs from the look's top bar, which must be positioned.

Nothing moves with reduced motion; the snow and the falling stars stop in a hidden tab and while the look does not
show the page. Decorations on list avatars (a leaderboard has fifty) hold still; the profile's moves.

## Decorations: who wears what

A player's slot is the last two digits of their number. The 100 slots are shared out among the decorations by the
mix's weights (often counts twice, rarely once, never not at all) in a fixed shuffled order, so the same player
wears the same decoration on every page and in both looks, and neighbouring numbers wear different ones. With One
kind everyone wears the one picked. Exodus draws a decoration with CSS alone: each slot's links to players
(`a[href$="07"]`) pick their drawing as a custom property, and the avatar inside draws it (`exodus/core/season.js`).

## Settings

The popup's Christmas section (`christmas.*` in `../shared/settings/schema.js`) saves one object, `rhythiaxChristmas`:
`on`, `snow`, `settle`, `scene`, `lights`, `decor`, `mix` (`{ decoration: 'normal' | 'rare' | 'off' }`), `title`,
`supporters`, `click`. `season.js` has the same defaults and choices (`CHRISTMAS`); a test checks they match.
The companion's settings (`modules.companion`, `companion.*`, saved as `rhythiaxCompanion`) are in the same section.
`rhythiaxSeasonNotice` holds the season whose card was shown (`christmas-2026` for December 2026 to January 2027).

`rhythiaxSeasonPreview: 'christmas'` runs the event outside its dates. The popup offers it (Features, Extras,
Preview Christmas) only in a development install, loaded from a folder; outside the season, reload open Rhythia tabs
after turning it on.

## Adding an event

1. Add it to `EVENTS` in `season.js` with its dates, settings key and settings (`options()`).
2. Make a folder for it with its files, each short, and an orchestrator like `christmas/christmas.js`.
3. List the files in both look groups of `../engines.js` and in its `SEASONAL`, and let each look start it.
4. Its popup section: its settings in `../shared/settings/schema.js`, and an entry with `event` in `SECTIONS` of
   `../popup/popup.js`, which shows it while `Season.current()` names the event.
