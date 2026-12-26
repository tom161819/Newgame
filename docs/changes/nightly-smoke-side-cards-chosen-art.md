# Nightly regression – side cards without a pending policy, chosen art with today's footprints

## What and why
Eighth step of repairing the nightly *Full browser regression* (red on `main` since 22 Nov 2026). Two more scenarios expected an older game; the game is right in both. Only smoke scripts change; no game code, no release.

## Files and systems
- `scripts/side-cards-smoke.mjs`: a tax change holds at once (owner point 87, `politika-panel.md`): the scenario no longer waits for the "from tomorrow" line and no longer calls `policy.cancel()`, which is gone. It checks that the tax changed at once and puts the old rate back with `policy.set('tax', …)`.
- `scripts/chosen-art-smoke.mjs`: footprints as in `src/data/objects`: Farmhouse 4 × 4, Barracks 4 × 5, Marketplace 4 × 4 (were 3 × 3).

## Implementation decisions
The footprints stay literals, like the other values in that smoke, so a changed footprint is noticed.

## Save/Load impact
None. SAVE_VERSION unchanged.

## Testing
`npm test` 1547 / 1547. `npm run build:pages`, then `npm run smoke -- --base=/Newgame/ --current-only` (cloud container, software rendering): `--side-cards` and `--chosen-art` PASS. Run alone, `--children`, `--storage-notices`, `--tips-hud`, `--decorations`, `--porch` and `--storage-window` PASS without a change.

## Notes for the next agent
- With `--keep-going`, a scenario on its own page can still fail after an earlier failure (`decorations`, `porch`, `storage-window` and `ui-theme` did, with a click timeout). Run a failed scenario alone before you read its error.
- Still failing alone, not yet analysed:
  - `--ui-theme`: **a game fault, not a stale smoke.** In the "Stone castle" style (buildings bar on top) the Buildings menu opens 540 px left of the window: at 1440 × 1000 `#buildings-panel` lies at x −540 … 900, so the All / Defense / Housing / Food categories cannot be reached and the click on `[data-building-category="housing"]` times out ("element is outside of the viewport"). The other five styles are fine. Start at `art/ui/ui-theme.css` lines 82–84 and `src/style.css` line 1148 (`html[data-ui-buildings-bar="top"]`). It is plan task `m-ui-stone-castle-nabidka`; the smoke stays as it is and goes green with the fix.
  - `--walk`: "standing villagers show the idle column" (`walk-smoke.mjs:20`).
  - `--ui-fixes-076`: "the storage step shows its bubble" (`ui-fixes-076-smoke.mjs:29`); it uses a step of the old tutorial, replaced by the start guide (see `nightly-smoke-start-guide-world-paths.md`).
  - `--castle-art`: "main and front layers", the Castle has no front layer (`front: null`, sprite `asset:castle:art-l1`, `castle-art-smoke.mjs:16`).
- Then `day-night` and the rest of the list in `nightly-getting-started-order.md`.
