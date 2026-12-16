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
