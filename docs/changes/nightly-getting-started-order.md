# Nightly regression – Getting started smoke follows the guide order

## What and why
The nightly workflow *Full browser regression* has failed on `main` every night since 22 Nov 2026 (31 runs, none green). The first failure is `scripts/getting-started-smoke.mjs`: after the Granary is finished it expected the current step `farmhouse`, but `GUIDE.tasks` in `src/data/guide.js` now continues with `builder` (Make a resident a Builder). The game is right, the smoke was stale.

## Files and systems
Only `scripts/getting-started-smoke.mjs` (one expected value). No game code, no release.

## Implementation decisions
The expected step is written as the literal `builder`, like the other literals in this smoke, instead of reading `GUIDE.tasks[1]`, so the smoke keeps noticing an unintended reorder.

## Save/Load impact
None. SAVE_VERSION unchanged.

## Testing
`npm run build:pages`, then `npm run smoke -- --base=/Newgame/ --full`: the Getting started step passes. The full run then stops at `animal-looks` (`waitForFunction` timeout at `scripts/animal-looks-smoke.mjs:27`); that step never ran on CI because the run stopped earlier, so it is not yet known whether it fails on CI too.

## Notes for the next agent
The full smoke stops at the first failure; `--keep-going` lists all of them. Expect more stale steps behind this one: the nightly run was never green, so later steps have not been checked against the game since they were written.

Local run of 16 Dec 2026 with `--full --keep-going` (cloud container, software rendering, Node 22): 35 steps PASS, 88 FAIL, and the run then aborted in `building-menu` (a storage dialog left open covers the click). Some failures are probably the environment (`performance` FPS) or follow-ons from an earlier failed step on the shared page; none were analysed. Failed steps: wiki marking walls-2 world-look-2 material-yard approved-art depleted-mine big-nature woodcutter-trees iron-mine-spot animals-3 farmhouse-store building-tooltip tutorial tutorial-v3 soldiers recruits marketplace gate world builder-workshop paths-v2 performance world-editor smooth-transitions walk children employment-spread ui-theme storage-window side-cards ui-fixes-076 chosen-art castle-art decorations porch day-night torches fire overview kingdom-bar ledger smelting military wheelwright stables horse-wagon pavement right-click pave-under hud-cargo event-feed housing zoom minerals forestry forestry-workers population granary-capacity farmer-establishment rock-mining castle-gathering demolition stockpile-cleanup repeat-placement farm-plots farm-blueprint job-menu e1 e2 e4 farmer-tending staffing idle-stone wildlife-clearance unit-commands employment-exclusions employment employment-2 chain-notices notices fog i18n save-transfer autosave save-compat seasons-menu season-transition.
