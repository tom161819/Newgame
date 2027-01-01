# 0.151.7 – Build with King waits for a free site

## What and why
The full regression on GitHub (run 53086599086) stopped in `--recruits`: the Armory the King was sent to build was not finished in 180 s. Reproduced here with the state printed: materials ready, site still `planned`, the King idle with no assignment. That is a fault of the game, found by the smoke.

## Files and systems
`src/systems/KingLogisticsSystem.js` (`continueMaterials`), `tests/logistics-construction.test.js`, `scripts/soldiers-smoke.mjs`, `CHANGELOG.md`, `package.json`, `package-lock.json`.

## Implementation decisions
- "Build with King" fetches the missing materials and then calls `ConstructionSystem.commandKing(site)` once. `commandKing` refuses an obstructed site (point 45: a person, an animal or goods on it, or rocks and trees still to clear). When a resident crossed the site at that moment (the Recruits patrol beside the new Barracks), the one attempt failed, the workflow was already closed and the King stood idle until the player sent him again.
- Now the King keeps the workflow while the site is obstructed and asks again with the existing 500 ms retry of `update`; `obstructed` also sends an idle resident beside the site, as for Builders. Status text: the existing `construction.obstructed`. Any other King command cancels the workflow as before.
- Rejected: retrying every failed `commandKing`. No route or a full site is not cured by waiting.
- soldiers-smoke: the Armory wait in `--soldiers` and `--recruits` is one helper with 360 s (the game runs at ×1 and the site's distance is random) and it names the site's, the King's and the obstruction's state when it fails.

## Save/Load impact
SAVE_VERSION unchanged (67). `workflowSiteId` and `buildAfter` were saved already; a save made while the King waits loads and he goes on waiting (covered by the new test).

## Testing
- New unit test "Build with King waits while somebody stands on the site and starts building once it is free": failed before the change (`workflowSiteId` null), passes after. `npm test` 1548 / 1548.
- `changelog:validate` PASS, build PASS. Alone on the 0.151.7 build: `--recruits` PASS (random world and the world of the failure, `MKW6-1555155555555555-RO8F1J3L`), `--soldiers` PASS, `--building-unlocks` with the base scenario PASS.

## Notes for the next agent
- `construction.obstructed` reads "Waiting until rocks and trees on the site are removed" also when a person stands there. A text of its own for people would be better; it needs the owner's wording in both languages.
- `commandKing` called from the construction window still refuses an obstructed site at once (status text only). Only the fetch-then-build handover waits.
