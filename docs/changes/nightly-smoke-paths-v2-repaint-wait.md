# Nightly smoke – paths-v2 waits for the local repaint

## What and why
The full regression for #236 (run 53094332911) passed 46 scenarios (`--approved-art`, `--recruits` and `--fishing` among them) and stopped in `--paths-v2`: "local repaint ({"painted":0,"builds":0})". The scenario passed in run 53082441604. Script only.

## Files and systems
`scripts/paths-v2-smoke.mjs`. No game code.

## Implementation decisions
- After one tile's wear is changed the script waited a fixed 1.5 s and then read the V2 statistics. The repaint comes with a later frame of the renderer; on a busy runner nothing had been built yet. The script now waits until one build with painted tiles shows (up to 15 s), then half a second for the rest of its tiles. The assertion is unchanged: exactly one build, fewer than 200 tiles.
- The failure text also names the changed tile, its level and the path style.

## Save/Load impact
None.

## Testing
`node scripts/browser-smoke.mjs --base=/Newgame/ --current-only --paths-v2` PASS twice on the 0.151.7 build (61 and 54 tiles repainted).

## Notes for the next agent
- The same script had its first fixed wait replaced on 31 Dec; the two `waitForTimeout(3500)` after the walks and the 1.2 s after `setPathRenderer('n12')` are still fixed.
