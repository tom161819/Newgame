# Nightly regression – iron-mine-spot, farmhouse-store and blueprint sites that the game refuses

## What and why
Fifth step of repairing the nightly *Full browser regression* (red on `main` since 22 Nov 2026). Two more scenarios expected an older game, and the shared blueprint helper clicked a refused site again and again. The game is right in all three cases. Only smoke scripts change; no game code, no release.

## Files and systems
- `scripts/iron-mine-spot-smoke.mjs`: the nearest Iron Deposit no longer has to be 18.6 tiles from the start; the check is that it exists on the map and has a free Iron Mine spot.
- `scripts/building-menu-smoke.mjs`: `placeBlueprint` remembers the sites the game refused and `chooseBlueprintSite(page,type,refused)` skips them; up to 8 sites instead of 4. The returned point also carries its `tile`.
- `scripts/farmhouse-store-smoke.mjs`: the Farmhouse store takes Wheat, Flour and Flax (Flax since 0.143.16).

## Implementation decisions
- The 18.6 tiles belonged to the playtest world of generator 4 (`MKW4-…`). The scenario's code is `MKW6-…` now and the same seed gives another map (28.3 tiles). The scenario was already rewritten for the mine built over its deposit (m-dul-na-lozisku); only this literal was left. The guarantee under test is the spot, not the distance.
- The slope rule (`tooSteep`, m-teren-vyska) cannot be read from the page: the relief is not on the scene. So the helper does not predict a refusal; it skips every site the game refused, whatever the reason. Before, `chooseBlueprintSite` returned the same first free site on every attempt, so four attempts were four clicks on one steep site.
- Other callers of `chooseBlueprintSite` pass two arguments and are unchanged.

## Save/Load impact
None. SAVE_VERSION unchanged.

## Testing
`npm run build:pages`, then `npm run smoke -- --base=/Newgame/ --current-only` (cloud container, software rendering): `--iron-mine-spot` PASS; `--farmhouse-store` PASS in 4 of 5 runs. The fifth run timed out after 120 s in `supplyAndBuild` (the King carrying materials to the Farmhouse) and was not reproduced; it may be the slow container, it is not explained.

## Notes for the next agent
- If `--farmhouse-store` times out in `supplyAndBuild` on CI too, look at how far the chosen site is from the stores (sites are 5–10 tiles from the King) before raising the timeout.
- Next stale steps in CI order: `building-tooltip`, `tutorial`, `tutorial-v3`, `soldiers`, `recruits`, `marketplace`, `gate`, `world`, `builder-workshop`, `paths-v2`, then the rest of the list in `nightly-getting-started-order.md`.
