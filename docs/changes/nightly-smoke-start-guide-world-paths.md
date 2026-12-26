# Nightly regression – start guide, Builder's Workshop, river colour and V2 paths

## What and why
Sixth step of repairing the nightly *Full browser regression* (red on `main` since 22 Nov 2026). Five scenarios expected an older game; the game is right in all five. Only smoke scripts change; no game code, no release.

## Files and systems
- `scripts/tutorial-smoke.mjs` (`--tutorial`): rewritten for the start guide (`GUIDE` in `src/data/guide.js`, owner 15 Nov 2026) that replaced the 15-step arrow tutorial. It checks: no modal window, the big arrow beside the Wiki button with the glowing box over it, clicks pass through, opening the Wiki moves the arrow to Getting started, "Got it" ends the guide and stores `newgame.guide.intro=done`, then the one-time "unemployed" tip.
- `scripts/tutorial-v3-smoke.mjs` (`--tutorial-v3`): the same placement checks as before (arrow beside its target, never over it, bubble clear, re-placed on resize, target clickable) at 1920×1080 and 1366×768, now for the guide's Wiki arrow instead of the old Builder step.
- `scripts/builder-workshop-smoke.mjs`: no longer expects the workshop in the Getting started tasks (the owner's task list does not have it).
- `scripts/world-smoke.mjs`: the deep-water tile is compared with a grass tile from the same ground layer instead of being "blue".
- `scripts/paths-v2-smoke.mjs`: runs on tile ground, and the tile whose wear it changes must be in sight.

## Implementation decisions
- The old tutorial steps (Builder, Hauler, Granary … Miner, House, Skip, Settings off/on) no longer exist, so those checks were replaced, not kept. `pruvodce-tipy-webgl.md` already named `--tutorial` as stale.
- The guide bubble is not checked against the open Wiki: the Wiki is a modal window over nearly the whole screen and the bubble has no free spot then. Whether that should look different is the owner's call, not this smoke's.
- River colour: `pruvodce`-era records say the approved "Czech river" colours are a grey green. The new check is "muted, and bluer than grass by 25", which holds for those colours (about 81, 98, 79) and would fail if water were painted as grass.
- V2 paths: on continuous ground (the default) paths are part of the cached ground and `PathV2Layer.tileOverlay` is never called, so `stats.painted` stayed 0. The overlays still draw paths on tile ground (`terrain.setGroundStyle('tiles')`, the developer switch), which is what this scenario measures. After the walk the fog is on and the ground shows remembered wear, so a change out of sight repaints nothing; the scenario now changes a tile in sight.

## Save/Load impact
None. SAVE_VERSION unchanged.

## Testing
`npm test` 1547 / 1547. `npm run build:pages`, then `npm run smoke -- --base=/Newgame/ --current-only` (cloud container, software rendering): `--tutorial`, `--tutorial-v3`, `--builder-workshop`, `--world`, `--paths-v2` PASS; `--marketplace` and `--gate` already passed.

## Notes for the next agent
- Nothing in the smoke covers paths on continuous ground (`pathSurface`); `--paths-v2` only covers the tile-ground overlays. A check of the real default would be worth adding.
- Still failing here, not yet analysed: `--building-tooltip` ("Farmhouse tooltip after 0.8 s"), `--soldiers` and `--recruits` (a `waitFor` timeout of 30 s each).
