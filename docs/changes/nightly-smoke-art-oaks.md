# Nightly regression – stale art and tree expectations (approved-art, big-nature, woodcutter-trees)

## What and why
Fourth step of repairing the nightly *Full browser regression* (red on `main` since 22 Nov 2026). Three scenarios expected the game as it was before later releases; the game is right in all three. Only smoke scripts change; no game code, no release.

## Files and systems
- `scripts/approved-art-smoke.mjs`: the Fisherman's Hut is the Blender render now (`fisherman-hut-render-0.v1`), drawn 191 × 169 with origin y 0.98225 (was 131 × 125 and 0.984).
- `scripts/big-nature-smoke.mjs`: thickets come from the second atlas `bush-atlas` (owner's Blender bushes, 18 Nov 2026) and their frames are `thicket-<w>x<h>-<hazel|bramble|mixed>-<season>-<view>`; rock ridges and obstacles stay in `nature-atlas`.
- `scripts/woodcutter-trees-smoke.mjs`: before a tree is set young, a grand oak is made plain with the game's own `naturalResources.setGrand(tree,false)`.

## Implementation decisions
- Woodcutter trees: the scenario set every grown tree to stage 2 by hand and left `grand: true` on grand oaks (2 × 2, m-duby). The save check rightly refused that ("check: nature: oak_tree 72,64"): `grand` is valid only on a stage 3 oak. It was the scenario's invalid tree, not a save bug in the game.
- The hut's size and origin stay literals, like the other values in that smoke, so a changed sprite is noticed.

## Save/Load impact
None. SAVE_VERSION unchanged.

## Testing
`npm run build:pages`, then `npm run smoke -- --base=/Newgame/ --current-only` with `--approved-art`, `--big-nature`, `--woodcutter-trees` and `--animals-3` (the last one fixed by the preview key change in `nightly-smoke-preview-key.md`): all four PASS (cloud container, software rendering).

## Notes for the next agent
Next stale steps, in CI order:
- `--iron-mine-spot`: the nearest Iron Deposit is 28.3 tiles from `startCentre()` where the scenario expects about 18.6, and the whole scenario still assumes a mine *beside* the deposit; since "An Iron Mine is built over its Iron Deposit, like a Quarry" it needs a rewrite, not a changed number. Check first whether the "free spot beside the nearest deposit" rule (generator 5) still exists in the game.
- `--farmhouse-store`: not stable. One run failed on a `deepEqual` of a goods list that starts with `wheat`, the next one earlier in the shared `placeBlueprint` helper (`scripts/building-menu-smoke.mjs`): "farmhouse blueprint not placed after 4 sites; status: The slope is too steep here". The helper picks sites without knowing the slope rule, so any scenario using it can fail by chance; teach it to skip steep sites (or try more sites) first, then look at the goods list.
- then the rest of the list in `nightly-getting-started-order.md`.
