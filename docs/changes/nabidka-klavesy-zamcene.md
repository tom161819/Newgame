# m-nabidka-klavesy-zamcene – keys in the Buildings menu skip locked cards

## What and why
Plan task `m-nabidka-klavesy-zamcene` (found by the nightly smoke, see #227). In the open Buildings menu End, Home and the arrow keys picked the target card by index among all cards and called `focus()` on it. A locked card is a disabled button and does not take focus, so the keys did nothing as soon as the neighbour (or the first / last card) was locked. In a played game most cards are locked, so the keyboard was practically unusable there, and the base smoke scenario failed at `scripts/building-menu-smoke.mjs:22` after any step that changed the kingdom (the red CI step of #226).

## Files and systems
- `src/ui/BuildingBar.js`: the key handler of the strip lists only `[data-building-id]:not(:disabled)`.
- `scripts/building-menu-smoke.mjs` (`horizontalStripSmoke`): first, last and last-but-one are taken among the enabled cards.
- `scripts/browser-smoke.mjs`: the init script that keeps `kingdomRanks` off now survives a scene restart.
- `CHANGELOG.md`, `package.json`, `package-lock.json`: release 0.151.3, shared with the Stone castle fix (`ui-stone-castle-nabidka.md`, taken over unchanged from #226).

## Implementation decisions
- One release for both fixes: the PR gate compares with `main` and allows one version step, and neither fix was published.
- Locked cards are skipped instead of being made focusable. Making them focusable would mean `aria-disabled` in place of `disabled`, which the click handler, the CSS and many smokes (`:not([disabled])`) rely on. A locked card cannot be chosen anyway; its reason stays readable with the pointer.

## Save/Load impact
None. SAVE_VERSION unchanged (67).

## Testing
`npm test` 1547 / 1547; `changelog:validate`, `version:check -- --base=HEAD^1` PASS; build with `--base=/Newgame/`; `npm run smoke -- --base=/Newgame/ --current-only` PASS alone and with `--ui-theme --right-click --needs --housing` (the base scenario runs after them on a changed kingdom; it stopped at line 22 before). Not run: `--full`, the Studio smoke.

## Notes for the next agent
- This branch holds the smoke repairs of #224 / #225 / #227 and the fix of #226; if it is merged, those four PRs can be closed.
- Two more reasons the base scenario failed after other steps were in the smoke, not the game: it clicked the Tower (locked in some kingdoms; now any enabled card), and the ranks came back on after a Load because Phaser restarts the same scene object and `this.kingdomRanks=true` then hit the plain own property the init script had left.
- A card that is unlocked but cannot be paid for stays an enabled button (only `status.unlocked` disables it), so it is still reached by the keys.
- Stale scenarios still to repair are listed in `nightly-smoke-top-bar-overview-night-sight.md`.
