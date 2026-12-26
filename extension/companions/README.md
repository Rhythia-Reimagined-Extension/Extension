# Companions

A small companion stands beside a profile's avatar: Lacuna, the black cat or the Rhythia Cube. It comes with a
seasonal event (`../seasonal/`) and shows only while one runs. The player picks it, and its options, in the event's
popup section (Christmas, under Companion). Click it and it reacts; hold and drag it, and it is
lifted, swings with the drag and falls where it is let go.

Exodus, Classic and the popup load these files (`../engines.js`, `../popup/popup.html`). They use neither
`../exodus/` nor `../legacy/`: each look mounts the companion itself (`exodus/core/shell.js`,
`legacy/content/features/companion/service.js`) and points it at the avatar.

## Layout

| Path | What it is |
|---|---|
| `audio.js` | `RhythiaX.PetSounds`: one AudioContext, the volume and the sound switch, and helpers more than one companion uses (`tools`: `env`, `noise`, `thump`, `chime`). Sounds are made with Web Audio; there are no sound files. |
| `three.js` | `RhythiaX.Pet3D`: a small 3D renderer. Shapes made of flat faces, turned, lit and drawn on a canvas. The low-poly cat and the cube use it. |
| `host.js` | `RhythiaX.Companion`: puts the chosen companion beside the avatar, drags and drops it, saves where it stands (`PLACE_KEYS`), and redraws it when the popup's choice changes. The popup loads it for those keys (Reset position). |
| `lacuna/` | Lacuna in three Christmas looks (Christmas, Santa, Reindeer): `sounds.js` (the accordion), `parts.js` (the CSS every look shares), `carols.js` (three carols in the public domain, about 8 s each, a player that can stop them, the parts of the figure and the motion of resting, playing and playing faster), `looks/<look>.js` (what each wears and plays), `lacuna.js` (steps on a click, being held). A click plays the carol, a second plays it faster, a third stops it; resting, Lacuna rings its bell every 12 s. |
| `cat/` | The black cat in a Santa hat, low-poly 3D: `sounds.js` (meows, purr, paws, and `voice()`), `lowpoly-model.js` (the cat's and the hat's faces), `lowpoly.js` (the cat moving), `cat.js` (puts it together). |
| `cube/` | The Rhythia Cube: `model.js` (its faces), `sounds.js` (heart sounds), `cube.js` (falling, tipping over, jumping). |

Each companion is one object, `RhythiaX.Pets.<name>`, which its files fill in turn (`Object.assign`). The
last file of the folder adds `name` and `create(ctx)`. `host.js` describes what `create()` gets and returns.

## Settings

The popup saves the choice as one object, `rhythiaxCompanion` (`companion.*` in `../shared/settings/schema.js`):
`pet`, `lacunaLook`, `catPose`, `sound`, `volume`. The on/off switch is `modules.companion`.
Where a companion stands is saved per look, as its feet's place from the avatar: `rhythiaxCompanionExodus` and
`rhythiaxCompanionClassic` (`{ fx, fy }`, `PLACE_KEYS` in `host.js`); the popup's Reset position removes both. A companion
keeps nothing else between pages: each starts at rest.

## Adding a companion

1. Make a folder `companions/<name>/` with small files: its look, its sounds (`RhythiaX.PetSounds.register`)
   and `<name>.js` last, which sets `name` and `create(ctx)`. Keep every file short; split a file that grows
   past a few hundred lines by what it does.
2. List the files in `COMPANIONS` of `../engines.js` (before `companions/host.js`; both looks load that list) and in
   `../popup/popup.html`, in the same order; `tests/boundaries.test.js` checks it.
3. Add it to the options of `companion.pet` in `../shared/settings/schema.js`. Settings only it uses go in the
   same tab, with `when: ['companion.pet', '<name>']`.
4. The tests check that each option has its folder (`tests/popup-layout.test.js`).

A new Christmas look of Lacuna is one more file in `lacuna/looks/`, made with `festive()` from `carols.js`, listed in
the same places before `lacuna/lacuna.js`, in `ORDER` in `lacuna.js`, and in the options of `companion.lacunaLook`.
