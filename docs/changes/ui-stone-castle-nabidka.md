# m-ui-stone-castle-nabidka – Stone castle: the Buildings menu opens inside the window

## What and why
Plan task `m-ui-stone-castle-nabidka` (found by the nightly `--ui-theme` smoke on 26 Dec 2026, game 0.151.2). In the "Stone castle" interface style the buildings bar is on top. Its menu opened 540 px left of a 1440 px window, so the categories could not be reached, and the bar itself covered the second row of the top bar (Kingdom overview). The other styles were fine.

## Files and systems
- `src/style.css`: the rule `html[data-ui-buildings-bar="top"] .buildings-bar:not([data-ui-free])` now restores `margin: 0 auto` and places the bar at `--top-bar-bottom` + 6 px.
- `src/ui/BuildingBar.js`: a `ResizeObserver` on `.inventory` (the top bar) writes `--top-bar-bottom` on `.buildings-bar`, relative to the bar's offset parent.
- `art/ui/ui-theme.css` is not changed (Grafika's file).

## Implementation decisions
- Cause: `art/ui/ui-theme.css` line 82 sets `margin: 0 0 4px` for a bar on top. It is more specific than the base rule that centres the bar (`margin: 0 auto`), so the bar went to the left edge. The open strip is placed with `left: calc(50% - 50vw)`, which is the window's left edge only for a centred bar. The fix restores the centring with a more specific rule in the game's CSS instead of editing the Studio's theme file.
- The old `top: 44px` came from a one-row top bar. The top bar has two rows on a wide window and more on a narrow one (about 86 px at 1440, 117 px at 900, 212 px at 390), so the height is measured, not a constant. 86 px is the fallback without `ResizeObserver`.
- `--top-bar-bottom` is written in every style; only the top-bar rule reads it.

## Save/Load impact
None. SAVE_VERSION unchanged (67).

## Testing
`npm test` 1547 / 1547 (twice; one earlier run reported a single failure that did not repeat and was not identified). `npm run changelog:validate` and `npm run version:check -- --base=HEAD^1` PASS. `npm run build -- --base=/Newgame/`, then `npm run smoke -- --base=/Newgame/ --current-only --ui-theme`: the UI Lab scenario PASSES in all six styles, Stone castle included. The same run then stops in the base scenario `building-menu-smoke.mjs:22` (`horizontalStripSmoke`, focus of a strip item); it stops at the same line on `main` without this change, so it is a stale check, not part of this fix. `--full` was not run. Measured in Chromium with the dev server, style Stone castle, world `MKW6-1555155555555555-1`: before, at 1440 × 1000 the bar was at x 0–361, y 44 and the panel at x −540…900; after, the bar is at x 540–900, y 91 and the panel at x 0…1440. At 900 × 700 and 390 × 800 the panel spans exactly the window and the bar starts under the top bar (y 123 and y 218).

## Notes for the next agent
- Not solved: in a narrow window (900 px and less) the centred bar on top lies over part of the Getting started header and of the open Kingdom overview list, which also start right under the top bar. At 1440 px nothing overlaps. If the owner uses Stone castle on a small screen, move those two down by the bar's height when `data-ui-buildings-bar="top"`.
- `--buildings-lift` (bottom items move up while the strip is open) is 0 for a strip on top, as before.
- The `--ui-theme` smoke needed no change; it failed only because of this fault.
