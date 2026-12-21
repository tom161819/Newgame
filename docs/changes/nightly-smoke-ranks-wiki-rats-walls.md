# Nightly regression – stale smokes after Castle-level unlocks (wiki, rats, marking, walls-2)

## What and why
The nightly workflow *Full browser regression* is still red on `main` (every night since 22 Nov 2026). After the Getting started fix (`nightly-getting-started-order.md`) the run stops at the next stale scenarios. This commit repairs the next ones in the order CI meets them. Only smoke scripts change; no game code, no release.

## Files and systems
- `scripts/browser-smoke.mjs`: the smoke context runs with the kingdom ranks off.
- `scripts/wiki-smoke.mjs`: the Knight page is checked by its training line.
- `scripts/animals-2-smoke.mjs`: rats are sampled until one is seen past the store edge (at most 30 s).
- `scripts/walls-2-smoke.mjs`: the part about the 1 × 1 Gate is gone.
- `scripts/getting-started-smoke.mjs`: waits for the stored collapsed flag.
- `scripts/world-look-2-smoke.mjs`: the Marketplace check follows the definition's footprint.

## Implementation decisions
- Since 0.149.x `GameScene` sets `scene.kingdomRanks=true`, so walls, the Gate, Barracks and others need a Castle level and the population is capped. The older scenarios place those buildings on a fresh map ("Needs Castle level 3 (Small town)" in `--marking`, and most of the `locator.click` timeouts on `#<building>-choice`). The game has no switch for the ranks, so the smoke context catches the assignment with an init script (a setter on `Object.prototype` that stores `false` on the scene). Nothing ships in the game. `SMOKE_RANKS=on` keeps the ranks for a future smoke of the ranks themselves; no such smoke exists yet.
- Wiki: training no longer needs a combat level (changelog "Training without a combat level"), so "Combat level needed 4" was replaced by "Training 60 s and 25 Gold".
- Rats: with a slow renderer six seconds of samples were sometimes not enough to see a rat 2.2 tiles away (1.4 measured); the game limit itself is unchanged.
- Walls 2: `wall_gate` is `buildable:false` since m-brana-2x2 (older saves only). The scenario now asserts that and keeps the wall tool, the Tower over a finished wall, the right click and the save.
- World look 2: the Marketplace is 4 × 4 since 13 Nov 2026 with approved art, so the fixed 3 × 3 tiles, scale `[1,1]` and size `195×116` were replaced by the definition's width and height, an unstretched sprite, a bottom within 6 px of the front corner and a width within 10 % of the diamond.

## Save/Load impact
None. SAVE_VERSION unchanged.

## Testing
`npm test` 1547/1547. `npm run build:pages`, then `npm run smoke -- --base=/Newgame/ --full` (cloud container, software rendering): passes through `--marking` (12 steps) and stopped at `--walls-2` before its rewrite. After the rewrite and a fix of a race in `--getting-started` (the collapsed flag is stored on the dialog toggle event, after the click returns) the run passes 14 steps, through `--walls-2` and `--residents-3`, and stopped at `--world-look-2`; after its fix `--world-look-2` passes alone (`--current-only --world-look-2`) and the next failure is `--material-yard`. Second `--full --keep-going` run (ranks off, before the walls-2, Getting started and world-look-2 fixes): 43 PASS, 84 FAIL.

## Notes for the next agent
`--full --keep-going` on 21 Dec 2026 before these fixes: 33 PASS, 90 FAIL. Many of those were the ranks. Run without `--keep-going` to see what CI sees; `--getting-started` fails under `--keep-going` but passes in the plain run (not analysed). `--material-yard`, `--depleted-mine` and `--employment-spread` share one cause: their search for a Quarry site on a Stone Deposit finds none (every anchor reports "The building needs 3 × 3 free tiles inside the map."); the search compares `scene.previewKey` with the ending `:false:null:null`, check that format and the Quarry placement rule first. `--woodcutter-trees` fails on its own page with "The game could not be saved (check: nature: oak_tree …)": find out whether the scenario builds an invalid tree or the game has a real save bug. Next stale steps: `material-yard` and `depleted-mine` (no valid Quarry site), `approved-art`, `big-nature`, `woodcutter-trees` (save check `nature: oak_tree`), `iron-mine-spot`, `animals-3`, `farmhouse-store`.
