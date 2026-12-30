# m-minimapa-telefon-lista – the closed Buildings bar covered the phone minimap

## What and why
Plan task `m-minimapa-telefon-lista`, found on 30 Dec 2026 by the `--event-feed` smoke. In a 390 × 844 window the closed Buildings / Army / Mark to clear bar (wrapped to two rows, x 60–330, y 732–836, z-index 10) lay over about three quarters of the minimap (x 217–366, y 760–834, z-index 9). A click there hit the bar, so the camera never moved, although the changelog of the event feed release promises that the phone minimap click centres the camera.

## Files and systems
`src/ui/BuildingBar.js` only: `updateLift()` and one `ResizeObserver` in the constructor. `--buildings-lift` on `.viewport` is the existing contract read by `.corner-stack` and `.camera-controls` in `src/style.css`; no CSS changed.

## Implementation decisions
`updateLift()` already lifts the map's bottom items above the open strip. It now also lifts them above the closed bar when the bar and `#minimap` overlap horizontally. Only the horizontal overlap decides: the lift moves the stack vertically, so a test that included the vertical position would switch itself off again. A bar placed on top (Stone castle) lifts nothing, because `bottomLift` returns 0 for a rectangle in the upper half. Rejected: narrowing the bar with CSS (`max-width`), which would wrap it to three rows on a phone and cover more of the map.
The observer watches the bar and the minimap, so wrapped rows, the minimap size buttons and a phone that starts narrow (no `resize` event) are covered.

## Save/Load impact
SAVE_VERSION unchanged (67).

## Testing
`npm test` 1547 / 1547; `npm run smoke -- --base=/Newgame/ --current-only --event-feed` PASS (it failed at `event-feed-smoke.mjs:24` before the change); the base scenario PASS.

## Notes for the next agent
The camera chips (`.camera-controls`, bottom left) read the same variable, so on a phone they move up together with the corner stack. Free-placed bars (`data-ui-free`) are measured the same way; a bar dragged over the minimap lifts the stack too.
