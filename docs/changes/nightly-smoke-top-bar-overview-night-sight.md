# Nightly smoke – overview in the top bar, night sight on hills, strip scroll

## What and why
Continues the repair of the nightly *Full browser regression* (after #224, #225 and `nightly-smoke-walk-guide-castle-level.md`). Four more scenarios were stale or unstable:
- `building-menu` (the base scenario every run starts with) failed by chance at line 22: after End the last card had the focus, but the strip had not finished scrolling it into view within two frames. On a loaded machine it failed in 8 of 24 runs, and it is the red step of the CI run on #226.
- `day-night` read `nightOverlay.dark`, which is now `nightOverlay.image` (light map, created on the first dark frame); expected a new game to still be at dawn when the page is ready; and compared night radii with the day sample.
- `overview` waited for the three summary chips that 0.149.29 removed when the Kingdom overview moved into the top bar.
- `kingdom-bar` still checked the bottom-left corner placement (its change record `prehled-nahore.md` asked for this rewrite).

## Files and systems
Only `scripts/building-menu-smoke.mjs`, `scripts/day-night-smoke.mjs`, `scripts/kingdom-overview-smoke.mjs`, `scripts/kingdom-bar-smoke.mjs`. No game code, no release.

## Implementation decisions
- `building-menu`: waits (up to 5 s) until the focused card lies inside the strip, then asserts as before.
- `day-night`: the first part of the day is `dawn` only while the day fraction is under 5 %. Night sight is compared with the full sight of the same moment (read with `fog.sightScale` switched off for 0.6 s and put back), because a resident's sight changes with his profession, and the hill bonus of whole tiles is added after the night factor (`FogOfWarSystem.update`): a source keeps its sight or sees `(full − hill) / 3 + hill`.
- `overview`: the summary strip `#kingdom-bar-summary` replaces the chips; "Unemployed n" must be there exactly when the list shows more than 0.
- `kingdom-bar`: the bar's toggle must lie inside `.inventory`; the open list must hang under the top bar, inside the window and clear of the camera chips, Notices, minimap, side buttons and the building strip. Where the scenario itself drags the Notices bar to the upper left, the Notices bar may lie over the list (the player's own choice). The fold, reload, strip and Notices drag checks are unchanged.

## Save/Load impact
None. SAVE_VERSION unchanged.

## Testing
`npm run build -- --base=/Newgame/`, then `npm run smoke -- --base=/Newgame/ --current-only` with `--day-night`, `--overview`, `--kingdom-bar`: PASS. Base scenario: six parallel runs PASS after the change (the same six failed or passed by chance before). Also run alone and PASS without a change: `decorations`, `porch`, `torches`, `campfire`, `wolves`, `fire`, `dev-fps`, `fog-brightness`, `minimap`, `walls`. `thieves` passed alone and failed once while other browsers were running (the thief was gone and no loot lay on the ground; not reproduced).

## Notes for the next agent
Failing alone, not yet repaired (first failing line): `ledger` (ledger-smoke.mjs:8), `smelting` (:12, the recipe text), `military` (:17), `wheelwright` (:18, timeout), `stables` (:21), `pavement` (:20, "Line is the default"), `event-feed` (:13, column order), `zoom` (:10, timeout), `minerals` (mineral-smoke.mjs:7), `forestry` (:9). The steps after `workplace-output` in `scripts/browser-smoke.mjs` have not been run alone yet.
