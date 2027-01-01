# Nightly smoke – boars do not scare the children in approved-art

## What and why
The full regression for #236 (run 53093113376) stopped in `--approved-art`, which had passed in the five runs before: three children were not out to play within 30 s of `mkDev.fillChildren(4)`. Script only.

## Files and systems
`scripts/approved-art-smoke.mjs`. No game code.

## Implementation decisions
- Children go out unless it is the rest window, winter keeps them in, or their house hides them: `ChildrenSystem.checkDanger` hides a house for a quarter of a day when a wild boar comes within ten tiles of one of its children. The scenario runs in a random world with boars in it (it checks their looks just before), so now and then one roams by the Castle. The cause on GitHub is not proven (the run printed no state); this is the only random condition in that path in spring by day.
- The part is about the children's looks and game loops, so `checkDanger` is stubbed and `hidden` cleared for the page before the dev fill, like `leadsWolf` in `--animal-looks`. Fleeing from boars keeps its own unit tests.
- The wait now fails with the children's states, the hidden houses, the rest window, season, day, night, pause reasons and the world code.

## Save/Load impact
None.

## Testing
`node scripts/browser-smoke.mjs --base=/Newgame/ --current-only --approved-art` PASS on the 0.151.7 build.

## Notes for the next agent
- Scenarios in random worlds keep failing one in several runs, each for its own reason (`world`, `fishing`, `recruits`, `approved-art` in this series). When one stops the nightly, give its wait a state dump first; the cause is then usually one line.
