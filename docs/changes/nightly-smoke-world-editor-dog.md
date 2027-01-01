# Nightly smoke – World Editor reload and the stray dog's place

## What and why
After #232 a local `--full --keep-going` was run on `e983642` (0.151.6) to see what waits behind `--world`, where the nightly has not been yet. Two scenarios failed alone as well; both scripts were at fault, not the game.

## Files and systems
`scripts/world-editor-smoke.mjs`, `scripts/dog-smoke.mjs`. No game code.

## Implementation decisions
- world-editor: `WorldEditor.persist` writes the last settings 300 ms after the last change. The script changed a slider, saved a preset and reloaded at once; when that took under 300 ms nothing was stored and the editor came back with default levels and a new seed ("last used settings restored after reload"). The script now waits until `newgame.worldEditor.last` holds the editor's current record (seed, levels, ground) before the reload. Rejected: writing at once in the game; losing the last 300 ms of slider moves on a closed tab does not matter to a player.
- dog: the stray dog was put 2.5 tiles below the King. In world `MKW6-1555155555555555-1` a grove stands there now, the click at the dog's place took the tree in front of it and the dog's window never opened. The dog is now put on the nearest open grass around the King (no resource within 4 tiles, no building within 6).

## Save/Load impact
None.

## Testing
- `--world-editor` failed twice alone before, PASS twice after; `--dog` failed twice alone before, PASS three times after (`node scripts/browser-smoke.mjs --base=/Newgame/ --current-only --<name>`).
- The other failures of the keep-going run pass alone without a change: `resource-groups marketplace ui-fixes-076 decorations torches kingdom-bar smelting`. `--performance` fails here on FPS only (software rendering, 7.7 FPS).
- `npm test` 1547 / 1547.

## Notes for the next agent
- The local keep-going run was stopped after `--minerals`: from `--smelting` on every scenario on the shared page failed in a cascade (`military`, `wheelwright`, `stables`, `horse-wagon`, `pavement`, `right-click`, `pave-under`, `fog-brightness`, `needs`, `mill-sails`, `hud-cargo`, `minimap`, `event-feed`, `housing`, `zoom`, `minerals`). `--smelting` passes alone (here it timed out after 158 s on a page that had already run 70 scenarios); whether it holds on GitHub will show in the nightly.
- `resource-groups` waits a fixed 700 ms for a preview with a 600 ms delay and `marketplace` a 30 s click; both failed once under load here and pass on GitHub. Give them a real wait if they ever fail there.
- Scenarios after `--minerals` were last run alone on 31 Dec (see `nightly-smoke-solo-run-fourteen.md`).
