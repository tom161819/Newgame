# Nightly smoke – the fair start counts grand oaks

## What and why
The nightly `--full` on `main` (run 52941615988, `dba8df2`) passed 43 scenarios and stopped at `--world`: "fair start: 24 trees and 16 stones within 20 tiles". The script was stale; no fault was found in the game.

## Files and systems
`scripts/world-smoke.mjs`. No game code.

## Implementation decisions
- The scenario starts a random world. `NaturalResourcesSystem.generate` tops the start up to `WORLD_GENERATION.fairStart.trees` (25) within 20 tiles of `PLAYER_START`; `generateOaks` (m-duby) runs afterwards, and every oak that starts grand removes the trees on the other three tiles of its 2 × 2 footprint. A start that had exactly 25 trees therefore shows 19–24. Logged per step on four failing codes: 25 after trees, mining, start Quarry and Iron Mine spot, 21–24 after the oaks.
- The assertion is now `trees + 3 × grand oaks >= 25` (grand oaks counted within 22 tiles, because an oak just outside the radius can take a tree inside it). It is the exact lower bound the generator keeps; a grand oak gives 10 Wood, so the start loses no wood. The failure text names the world code, so a failing world can be started again.
- Rejected: topping the start up again after the oaks in the game. It would change the worlds of existing codes for a rule the game already keeps in wood.

## Save/Load impact
None.

## Testing
- 40 random worlds before the change: 6 below 25 trees (21, 23, 24, 23, 24, 23), each with grand oaks near the start.
- 45 more random worlds with the new rule: 11 below 25 trees (19–24), all pass; stones 10–15 in all 85.
- `node scripts/browser-smoke.mjs --base=/Newgame/ --current-only --world` PASS three times. `npm test` 1547 / 1547.

## Notes for the next agent
- This explains why `--world` failed in the earlier local `--full --keep-going` and passed alone: about one random world in five.
- `generateOaks` removes the neighbouring trees before it asks `grandRoom`; should `grandRoom` refuse, the trees are gone and no grand oak stands for them. Not seen in 85 worlds; if the new assertion ever fails, start the printed code and look there first.
- The nightly has not yet reached the scenarios after `--world` on GitHub (about 95 of them). The job's limit is 40 minutes and the first 43 scenarios took 18; watch whether the whole run fits.
