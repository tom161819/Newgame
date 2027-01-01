# Nightly smoke – the fishing fixture's hut and a readable timeout

## What and why
With #232 and #233 the full regression on GitHub (run 53078558732, `4646d34`) passed 45 scenarios, `--world` and `--builder-workshop` among them, and stopped in `--fishing` at the wait "the Fisher walks with the approved look" (60 s). The same line stopped run 52723211613 on 30 Dec. It has never failed here: eleven passes alone, one in a full run, one at game speed ×3.

## Files and systems
`scripts/fishing-smoke.mjs`. No game code.

## Implementation decisions
- The cause on GitHub is not proven. One fault of the fixture is: it pushes a 2 × 2 hut into the map on "the free spot nearest the Castle, 18–25 tiles from water" without the game's placement rules. In worlds where the Castle itself is that far from water the hut lands among the residents (seen here: hut at 55,52, King at 55,53, the chosen worker one tile away). A worker on a tile the fixture blocks cannot leave it and never walks. The hut now keeps two tiles away from the King and every living worker, as the game's own placement would refuse the site.
- Both waits (walks with the look; fishes) now fail with the Fisher's and the game's state in the message: profession, work state and task, position, look, whether the look is loaded and shown, texture, pause reasons, speed, hidden page, renderer, hut site with its shore spots and distance, world code. Checked with a forced timeout.

## Save/Load impact
None.

## Testing
`node scripts/browser-smoke.mjs --base=/Newgame/ --current-only --fishing` PASS three times after the change (hut 21, 17 and 22 tiles from the water). `npm test` 1547 / 1547. The full regression was started on GitHub for this branch; see the PR for its result.

## Notes for the next agent
- If `--fishing` stops on GitHub again, read the state in the error line first. Not the cause, checked here: game speed (×3 passes), the Fisher's sex (both have a walk sheet), the scenario order (the local full run passes it after the same 44 scenarios).
- The fixture's hut is 2 × 2; the game's Fisherman's Hut is 3 × 3 since the approved render. The scenario does not depend on it.
