# Nightly smoke – every scenario run alone, fourteen repaired

## What and why
The nightly `--full` on `main` stopped at `--fishing` (run 52723211613). On 31 Dec 2026 every scenario from `--pave-under` on, and every scenario that failed in a local `--full --keep-going`, was run alone on the 0.151.5 build. Fourteen scripts now follow the current game; one real fault was found and fixed in the same release (`jazyk-notices-cast-dne.md`). No assertion was dropped: each expected value follows the game's data or the current, intended behaviour.

## Files and systems
`scripts/{animal-looks,fishing,paths-v2,employment,employment-exclusions,population-job-menu,notices,e4,demolition,farmer-establishment,farmer-tending,i18n,building-menu}-smoke.mjs`. No game code here.

## Implementation decisions
- animal-looks: wolves spawned by day leave for the map edge at once and are removed there (NightThreatSystem.leadsWolf); the scenario only looks at them, so `leadsWolf` is stubbed for the page. It passed or failed by machine speed before.
- fishing: the hut is searched 18–25 walking tiles from the shore; the game's own distance comes out up to three tiles shorter than the script's search, so 15 sometimes gave 14 and failed the "water is far" check. The CI timeout at line 34 was not reproduced (five local passes).
- paths-v2: waits for the first painted V2 tile instead of a fixed 1.5 s (frame budget on a slow renderer).
- employment: expected priorities = `EMPLOYMENT_PRESETS.food` plus the Miner set by hand (Weaver and Tailor were missing).
- employment-exclusions: automatic employment also fills the Hauler (0.119.0), so the dismissed worker is rehired in the open Quarry or as the Hauler; nobody goes to the excluded Quarry.
- job-menu: the menu shows "Name (taken / seats)" (`jobStatLabel`), not "(n free)".
- notices: counts, click and dismiss are scoped to `li.notice-construction`; the empty smoke start may also show the low food notice.
- e4: the Royal tasks card is hidden while the start guide runs; the guide is put aside and restored. The task count comes from `ROYAL_GOALS.length` (6).
- demolition: a click on a finished Tower opens the building detail at once (point 49); no Details click.
- farmer-establishment, farmer-tending: the Farmhouse is 4 × 4, the fixture Farmer stood inside it (y+4) and never moved; he now stands below the house, by its height.
- building-menu (base scenario, phone part): the start guide is put aside for the 390 px part. After the language step of `--i18n` the guide's bubble lay over the Buildings bar and took the click; see the notes.

## Save/Load impact
None.

## Testing
Alone on the 0.151.5 / 0.151.6 build, `node scripts/browser-smoke.mjs --base=/Newgame/ --current-only --<name>`: PASS for the fourteen above and for `pave-under right-click world world-editor ui-fixes-076 decorations kingdom-bar smelting horse-wagon stables military wheelwright dev-fps fog-brightness needs mill-sails hud-cargo minimap event-feed walls housing zoom minerals forestry forestry-workers population workplace-output granary-capacity rock-mining castle-gathering stockpile-cleanup repeat-placement farm-plots farm-blueprint e1 e2 staffing idle-stone wildlife-clearance unit-commands employment-2 chain-notices save-transfer autosave save-compat`, plus `pavement` and `fog` (previous commit).

## Notes for the next agent
- Still failing alone, NOT repaired: `--seasons-menu` (`seasons-menu-smoke.mjs:14`: the pixels of terrain chunk 5,5 do not change after Seasons is switched off in Settings, even after 20 s) and `--smooth-transitions` (`:85` "step 1: 4 !== 1" once `settle` is given 240 s; with 60 s it stops at `settle`, 12 chunks waiting). Both concern the seasonal ground repaint; whether the scripts read a texture the continuous ground no longer uses or the repaint is at fault was not found out.
- `--performance` fails here on FPS (software rendering, 5 FPS); judge it on CI only.
- In `--full --keep-going` a failure on the shared page cascades (after `--smelting` failed, `military`, `wheelwright`, `stables`, `horse-wagon`, `pavement`, `right-click`, `pave-under` failed too and pass alone). `--world`, `--world-editor`, `--ui-fixes-076`, `--decorations`, `--kingdom-bar`, `--smelting` failed in that run and pass alone: order or load dependent, not looked into.
- Scenarios before `--pave-under` that passed in the keep-going run were not run alone.
- Phone, start guide: with many windows open at 390 px the guide's bubble finds no free room and can lie over the Buildings bar (plan item `m-pruvodce-telefon-lista`).
