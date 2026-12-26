# Nightly regression – soldiers and recruits in the Army tab, building tooltip and edge scrolling

## What and why
Seventh step of repairing the nightly *Full browser regression* (red on `main` since 22 Nov 2026). Three more scenarios expected an older game; the game is right in all three. Only smoke scripts change; no game code, no release.

## Files and systems
- `scripts/soldiers-smoke.mjs` (`--soldiers`, `--recruits`): soldiers are looked up in the Army tab (`#army-tab`, `#army-panel .army-row[data-army-id]`, title "Army · N (units, Recruits, on guard)") instead of the Soldiers group of the Population panel, which no longer exists. A trained Archer has range 9 (owner 18 Nov 2026: long-range units shoot 50 % further), not 6.
- `scripts/building-tooltip-smoke.mjs` (`--building-tooltip`): the pointer leaves the map over the title bar (100, 22) instead of the window corner (5, 5), and waits three frames there before it comes back; a check that expects the tooltip waits up to 4 s more for it.

## Implementation decisions
- A click on an Army row is checked through `armyPanel.picked` and the row's `aria-pressed`; the old check (`populationSidebar.selectedId` and a camera pan target) belonged to the removed list. `closeArmy` also clears the map selection that follows the Army choice, so the unit command bar does not cover later clicks.
- Building tooltip: the cause was not timing. `WorldCamera` scrolls the map while the pointer is within 15 px of the window edge (`EDGE_SCROLL_PX`), so parking the mouse at (5, 5) moved the camera and the building was no longer under the point measured before. Found by tracing `StorePreview.hoverBuilding`: after the corner the same screen point hit no building.
- The "nothing after 0.4 s" check keeps its exact time (no extra frame wait after the pointer arrives).

## Save/Load impact
None. SAVE_VERSION unchanged.

## Testing
`npm test` 1547 / 1547. `npm run build:pages`, then `npm run smoke -- --base=/Newgame/ --current-only` (cloud container, software rendering, about 5 frames a second): `--soldiers` PASS; `--building-tooltip` PASS twice; `--recruits` PASS once, and once it timed out after 180 s while the King built the Armory (before the range check was fixed; not reproduced, probably the slow container).

## Notes for the next agent
- `scripts/ledger-smoke.mjs` and `scripts/smelting-smoke.mjs` also park the mouse at (5, 5): if they fail on a hover or a click that misses, edge scrolling is the first thing to check.
- Next steps in CI order, not yet looked at: `walk`, `children`, `storage-notices`, `ui-theme`, `storage-window`, `side-cards`, `ui-fixes-076`, `tips-hud`, `chosen-art`, `castle-art`, `decorations`, `porch`, then the rest of the list in `nightly-getting-started-order.md`.
