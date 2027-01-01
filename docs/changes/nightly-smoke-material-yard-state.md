# Nightly smoke – material-yard names its state when the Quarry pile does not grow

## What and why
The full regression for #236 (run 53097011379) stopped in `--material-yard` at the wait "the Quarry pile reaches 6 stone without a Hauler" (120 s at game speed ×3). The scenario passed in the six runs before. The cause is not known, and it was not reproduced here.

## Files and systems
`scripts/material-yard-smoke.mjs`. No game code.

## Implementation decisions
- Nothing was loosened: the wait and its limit are as they were. A timeout now carries the Miner's state (work state, task, message, cargo, position, workplace), the stock of the Quarry pile and the yard, the Quarry's deposit and what is left in it, day, night, speed, pause reasons and the world code.

## Save/Load impact
None.

## Testing
`node scripts/browser-smoke.mjs --base=/Newgame/ --current-only --material-yard` PASS on the 0.151.7 build. The state dump itself was not forced to run.

## Notes for the next agent
- When the nightly stops here again, the error line says whether the Miner stopped (rest, no path, deposit empty) or the stone went elsewhere. Then decide between the script and the game.
