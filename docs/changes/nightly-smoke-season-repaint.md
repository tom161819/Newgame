# m-smoke-sezony-prekresleni – seasons-menu and smooth-transitions follow the gradual season change

## What and why
Plan task `m-smoke-sezony-prekresleni`: the last two scenarios that failed alone after the 0.151.6 nightly work. Both scripts were stale; no fault was found in the game.

## Files and systems
`scripts/seasons-menu-smoke.mjs`, `scripts/smooth-transitions-smoke.mjs`. No game code.

## Implementation decisions
- seasons-menu: the ground takes a new season look chunk by chunk over frames (m-plynule-prechody). The script hashed chunk 5,5 two frames after the jump to winter, while the chunk was still dirty and carried the summer picture, so "winter" and "summer" were the same hash. `settled()` now waits until the chunk's ground cache stamp matches `terrain.groundLook(5,5).key` and the chunk is not dirty, before each of the three readings. The repaint does run while Settings keeps the simulation paused; the assertion text says "while paused", no longer "immediately".
- smooth-transitions: the change has `SEASON_TRANSITION.steps` steps (24, was 9): the five sampled places in the window are counted in today's steps. The night tint is neutralised through `dayNight.darkness` too, because the night overlay reads `darkness()` since the light map (the old `ambientAlpha` override no longer removed it, so dawn darkened the picture before the Load only). The start guide is put aside: its bubble lay in the measured area before the Load only (`newgame.tutorial = off` no longer stops the guide of a new game). `settle` may take 240 s (60 s was too short on a slow renderer: 12 chunks still waiting).

## Save/Load impact
None.

## Testing
`node scripts/browser-smoke.mjs --base=/Newgame/ --current-only --seasons-menu` PASS three times, `--smooth-transitions` PASS twice (season steps before 109.2 → 3: 109.6 → 8: 117 → 13: 146.8 → 19: 171.5 → 21: 172.6 → after 172.7; Load mid-change identical). `npm test` 1547 / 1547.

## Notes for the next agent
- With this every scenario from `--pave-under` on passes alone, and so do those that failed in the local keep-going run, except `--performance` (FPS, software rendering here; judge on CI).
- Watch the next nightly `--full` on GitHub: it runs the scenarios on shared pages in one order, which was not reproduced cleanly here (a failure cascades in `--keep-going`).
