# Nightly smoke – settings left in the browser, the feed's pause shift, a grand oak in forestry

## What and why
The scheduled nightly of 1 Jan 2027 (run 53122530412, main `e64c5f9`) passed 62 scenarios in 27.5 minutes and stopped in `--ui-fixes-076`: the More toggle read "Méně" instead of "Více". Plan task `m-smoke-nocni-full-dobeh`. Scripts and the workflow only; no game code, no release.

## Files and systems
`scripts/ui-fixes-076-smoke.mjs`, `scripts/ui-theme-smoke.mjs`, `scripts/side-cards-smoke.mjs`, `scripts/event-feed-smoke.mjs`, `scripts/forestry-smoke.mjs`, `scripts/building-menu-smoke.mjs` (`supplyAndBuild`), `scripts/building-tooltip-smoke.mjs`, `scripts/material-yard-smoke.mjs`, `scripts/dog-smoke.mjs`, `scripts/unit-command-smoke.mjs`, `.github/workflows/full-browser-regression.yml`.

## Implementation decisions
- All scenarios of one run share a browser context, so `localStorage` carries over. Three leaks were found by running the neighbours in a row (`--ui-theme --storage-window --side-cards --ui-fixes-076 --kingdom-bar`, reproducible every time):
  - an earlier scenario leaves the HUD details open (`newgame.hud.details`), so the toggle reads "Méně": `ui-fixes-076` checks the label's language, so it now starts with the details folded and puts the key back;
  - `ui-theme` left `newgame.uiStyle=classic`, `newgame.buildingCategory=housing` and a rewritten `newgame.settings`; `side-cards` left `newgame.uiStyle=stone-castle` (buildings bar on top). After them `ui-fixes-076` failed on "the arrow leaves the Build menu free" / "bubble over the Population panel" and `kingdom-bar` on the building strip. Both scenarios now put back what the run came with.
- `event-feed` timed out in one local chain run of three. Cause (read in `EventFeed.update`): on the first update after a pause every line's life grows by the pause's length, and the scenario shortened the lives in the same call that ended the pause, so the lines lived for the whole pause again (more than its 5 s wait on a slow machine). It now waits for that update (`pausedAt===null`), cuts the lives, and waits for those lines to go; a timeout prints the feed's state.
- `forestry` fells the nearest grown tree and expects the definition's 6 wood; once it was a grand oak (10). It now passes grand oaks over; their yield is covered by `tests/oak-renders.test.js`.
- `forestry-workers` (the next scenario, same world) expects 5 or 6 wood in the Woodcutter's hands; after a grand oak he carried 8 (his load) and left 2 lying, and every later count is for one ordinary tree. The scenario now makes the world's grand oaks plain (`NaturalResourcesSystem.setGrand(o,false)`, the call used when one is felled) before the Woodcutter starts; the baseline it loads at the end brings them back. The check names the cargo.
- The manual run 53244235262 on this branch stopped earlier, in `--building-tooltip`, which had passed in every run before: the click on a fresh site opened no construction window within 30 s. `supplyAndBuild` (shared by about forty scenarios) picks an exposed spot and clicks afterwards; someone walking through takes the click. It now tries the click three times, closes a window the stray click opened with Escape, and the last timeout names the open windows and the site. The cause on GitHub is not proven (no state was printed). Locally the same scenario failed once in `hoverPoint` ("No exposed surface"): that search now repeats for up to 6 s.
- `material-yard` (manual run 53247231913, and 53097011379 the day before: the Quarry pile did not grow to 6 stone in 120 s). Cause found by forcing the timeout and reading the state: the game starts with a Hauler of its own, besides the one the scenario hires. While he carries the Starter Stockpile's 40 stone to the yard the pile grows; in a slower run he is done with it (yard 43 stone instead of 8) and takes every mined stone away at once. The "without a Hauler" step now lets every Hauler go. The state dump stays, with the Miner's presence at the Quarry (one Miner of three works at factor 0.6), rest and the other workers.
- `supplyAndBuild`'s 120 s wait for the King's deliveries prints the site, the King and the stores on a timeout (one local timeout in `--stables`, not seen again, cause unknown).
- `dog` (manual run 53249791227 stopped there after 54 scenarios, and one local run): the Hunter's button never showed "28 %". That is a level-1 Hunter's chance; the expected number now follows the level of the resident the scenario makes a Hunter, and a timeout prints the offered Hunters, the window's text and the dogs. Cause not proven.
- `unit-commands` (first reached locally in this series): a box drawn with the mouse selected nobody when read right after the mouse went up; it now waits up to 5 s for the selection. Passed alone before and after, so only the next chain run shows whether that was the cause.
- The job limit goes from 40 to 120 minutes: half of the suite takes 27.5 minutes on GitHub.

## Save/Load impact
None.

## Testing
On the 0.151.7 build, in this sandbox (slower than GitHub): the five UI scenarios in a row PASS after the fix (two of them failed before it, every time); the shared-page chain `--ledger … --event-feed` PASS, then on to `--minerals` PASS with the feed fix. See the plan task's comments for how far the chain got after the forestry fix. A whole local `--full --keep-going` run is of little use past the first shared-page failure: everything after it fails in a row.

## Notes for the next agent
- The scenarios from `--ledger` on share one page and one long game; a subset of them behaves differently from the chain (`--hud-cargo --minimap --event-feed` alone fails in `hud-cargo`). Reproduce with the chain from `--ledger`, without `--keep-going`.
- A scenario that changes a setting kept in `localStorage` must put it back in `finally`. When a UI scenario fails only in the full run, run it after its neighbours and compare `localStorage` before and after each.
- Locally failed once each in the loaded full run and passed alone: `--resource-groups` (store preview after 0.7 s), `--dog`, `--decorations`, `--material-yard` (Miner at "Mining 76 %", empty pile after 120 s). `--material-yard` is explained above; the other three are not changed here.
