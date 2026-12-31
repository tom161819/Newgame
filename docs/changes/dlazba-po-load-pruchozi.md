# m-dlazba-po-load – ordered Stone Pavement blocked the way after a Load

## What and why
Found on 31 Dec 2026 by the `--pavement` smoke, which the previous nightly run left failing at `pavement-smoke.mjs:30` without a cause. A pavement blueprint is walkable when it is ordered (`ConstructionSystem.plan` skips `map=1` for `pavement`), but `loadGameState` marked every unfinished building as blocked, pavement blueprints included. After a Load people had to walk around the ordered tiles, and a Builder who stood on one at the moment of the save had no route anywhere: every site got "unreachable for some builders" and the road was never finished. The smoke failed whenever the Builder happened to stand on the road when the snapshot was taken.

## Files and systems
- `src/systems/GameStateLoader.js`: the building loop leaves the map alone for a pavement blueprint (ground stays ground, a host building under it stays blocked by its own record).
- `src/systems/MineralSystem.js` (`restoreTiles`): the same rule when a mined tile is put back; a pavement blueprint is not "solid".
- `tests/stone-pavement.test.js`: the Save/Load test asserts that the blueprints are walkable after the Load.
- `scripts/pavement-smoke.mjs`, `scripts/fog-smoke.mjs`: see below. No other game code.

## Implementation decisions
The loader skips the tiles instead of writing 0: pavement ordered under a finished building (#150) must not open that building's tiles, whatever the order of the records. Finished pavement has no building record, so nothing else changes.
Smokes:
- pavement: the last comparison after Load raced with the Builder who was still laying the courtyard; it now checks that every saved tile is paved and the removed road tiles are not.
- fog (`hiddenInteractionSmoke`): the King is sent by select + right click (0.126.0) and the script waits for his order, because Phaser handles the click in the next frame; the camera is at zoom 2, since at 0.9 the two hidden tiles lay under the bar of the selected King; subject sight is 7.5 by day and falls in sixths to `DAY_NIGHT.nightSight` (a third, not a half), per subject.

## Save/Load impact
SAVE_VERSION unchanged (67). The saved data is the same; only the walkability rebuilt on Load changed, so existing saves of this schema load correctly.

## Testing
`npm test` 1547 / 1547, `npm run smoke -- --base=/Newgame/ --current-only --pavement` PASS twice in a row (failed four times in a row before the fix, the state dump showed `map` 1 on the ordered tiles and the Builder standing on one), `--fog` PASS, base scenario PASS.

## Notes for the next agent
- `--full` and the Studio smoke were not run here.
- The debugging pattern that found this: on a `waitForFunction` timeout dump `scene.map` around the site, `constructionSystem.goals(site,worker)` and the site's `unreachableReason`.
- When a smoke click "does nothing", log `document.elementFromPoint` first: HUD bars (selected units, Buildings) cover the bottom centre of the canvas.
