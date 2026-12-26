# Nightly regression – smokes read the five-part building preview key

## What and why
Third step of repairing the nightly *Full browser regression* (red on `main` since 22 Nov 2026; earlier steps: `nightly-getting-started-order.md`, `nightly-smoke-ranks-wiki-rats-walls.md`). `--material-yard`, `--depleted-mine` and `--employment-spread` found "no valid Quarry site". The game was right: `GameScene.updateBuildingPreview` builds `previewKey` as `x,y:provisional:error:gate:facing`, and the smokes still compared the older four-part form (`…:false:null:null`), so a valid site (`x,y:false:null:null:null`) never matched. Only smoke scripts change; no game code, no release.

## Files and systems
`scripts/{material-yard,depleted-mine,employment-spread,animals-3,e1,tutorial,performance,zoom,mineral}-smoke.mjs` and `scripts/balance-sim.mjs`: one comparison each.

## Implementation decisions
A site is valid when the key contains `:false:null:` right after the tile (not provisional, no error); the gate axis and the facing behind it are not compared, so another field added to the key later does not break the smokes again. `zoom` and `mineral` keep their exact tile and use `startsWith`.

## Save/Load impact
None. SAVE_VERSION unchanged.

## Testing
`npm run build:pages`, then `npm run smoke -- --base=/Newgame/ --current-only` with `--material-yard`, `--depleted-mine` and `--employment-spread`: all three PASS (cloud container, software rendering). The other seven edited scripts were syntax-checked (`node --check`) but not all re-run here.

## Notes for the next agent
Still failing when run alone on 25 Dec 2026, not analysed in this commit: `--approved-art` (a sprite size `[191,169]` where `[131,125]` is expected), `--big-nature` (texture `bush-atlas` where `nature-atlas` is expected), `--woodcutter-trees` (save check `nature: oak_tree`), `--iron-mine-spot`. After those come `animals-3`, `farmhouse-store` and the rest of the list in `nightly-getting-started-order.md`.
