# Nightly smoke – soldiers' idle frames, guide step, levelled Castle

## What and why
Continues #224 and #225 (this branch starts at the head of #225). Three scenarios of the nightly *Full browser regression* failed even when run alone, each because the game moved on after the scenario was written:
- `walk` expected every standing figure to show column 0 of the three-column walk sheet. Since m-vojaci-3d (0.146.0) soldiers have an animated sheet of 24 columns and shift their weight while standing (`soldierIdle` in `src/data/objects/approvedArt.js`).
- `ui-fixes-076` opened step 15 of the arrow tutorial ("Storage and workshop"). The start guide replaced that tutorial on 15 Nov 2026 and has two steps, `wiki` and `tasks`.
- `castle-art` expected the stone keep with a front battlement layer, five lights and the King on its platform. Since m-hrad-urovne a new game starts with a level 1 Castle (wooden hall), which `levelDefinition` in `src/game/buildings.js` builds without front layer, lights, platform or interactions.

## Files and systems
Only `scripts/walk-smoke.mjs`, `scripts/ui-fixes-076-smoke.mjs` and `scripts/castle-art-smoke.mjs`. No game code, no release.

## Implementation decisions
- `walk`: a standing soldier (a view with `idleCol`) must show exactly the idle column his view chose (`frame % 24`); the check for villagers is unchanged. An attacking soldier is left out, he plays a combat column.
- `ui-fixes-076`: the overlap checks now run on the `tasks` step with the Build menu open; the arrow must stay clear of the whole Build menu instead of the Infrastructure tab the old step pointed at. The scenario also clears and restores `newgame.guide.intro`.
- `castle-art` is rewritten for level 1: `art-l1` sprite, 4 x 4 footprint, no front layer, no lights, and an `enter` command leaves the King on the ground. The step keeps its name and flag so the nightly list does not change.

## Save/Load impact
None. SAVE_VERSION unchanged.

## Testing
`npm run build -- --base=/Newgame/`, then `npm run smoke -- --base=/Newgame/ --current-only --walk`, `--ui-fixes-076` and `--castle-art`: all three PASS (cloud container, software rendering). Before the change each failed at its first stale assertion.

## Notes for the next agent
The stone keep (castle-keep v1: front layer, lights, King on the platform) is still in the game for a Castle without a level, but a new game cannot make one and the current SAVE_VERSION has no such save in the smoke, so nothing covers it now. The upgrade to levels 2–4 is not covered by a browser smoke either.
