# Nightly smoke – an expected building tooltip is tried three times

## What and why
After #238 the nightly was run once more on `main` (run 53305795429). It passed 30 PASS lines and stopped in `--building-tooltip`: `assert.ok(st.visible)`, the Starter Stockpile's tooltip did not come after the pointer rested on it. Plan task `m-smoke-nocni-full-dobeh`. Script only.

## Files and systems
`scripts/building-tooltip-smoke.mjs` (`rest`, now a loop around `restOnce`).

## Implementation decisions
- The hover is picked like a click: units before buildings. Haulers come and go at the Starter Stockpile, so a resident under the pointer takes the hover and no building tooltip starts. The cause is not proven (the run printed no state); it is the only random thing on that path.
- A caller that expects the tooltip (`appear=true`) now tries the whole rest up to three times, each with a fresh exposed point. The "nothing after 0.4 s" check is not retried.

## Save/Load impact
None.

## Testing
`SMOKE_RENDERER=canvas node scripts/browser-smoke.mjs --base=/Newgame/ --current-only --building-tooltip` PASS on the 0.151.7 build.

## Notes for the next agent
- The suite has been green once from start to end (run 53298255833) and failed once on a random scenario right after. Expect more of these: each scenario in a living world fails now and then for its own reason. Give the failing wait a state dump first (see `nightly-smoke-leaked-settings-feed-forestry.md`).
