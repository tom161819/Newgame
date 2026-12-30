# Nightly smoke – ten more stale scenarios (ledger … forestry)

## What and why
The nightly `--full` run on `main` still stopped on stale scenarios listed as open in PR #228: `ledger`, `smelting`, `military`, `wheelwright`, `stables`, `pavement`, `event-feed`, `zoom`, `minerals`, `forestry`. Each script now checks the game's current, intended behaviour; nine pass, `pavement` gets further but still fails. One of them (`event-feed`) found a real fault, fixed in the same release (`minimapa-telefon-lista.md`).

## Files and systems
`scripts/{ledger,smelting,military,wheelwright,stables,pavement,event-feed,zoom,mineral,forestry}-smoke.mjs` and one line of the shared `scripts/fog-smoke.mjs`. No game code.

## Implementation decisions
Expected values come from the game's data where possible (imports from `src/data/**`), not new literals.
- ledger: starting subjects = `POPULATION.initial + CASTLE_START_EXTRA_RESIDENTS`; the day-1 apple delta is computed from the food schedule (Normal ration is 0.8 portions).
- smelting: recipe, fixtures, XP and receipts from `PRODUCTION_RECIPES.smelter` (2 Ore + 2 Wood, 25 s, 0.148.2); the Hauler is hired by automatic employment (0.119.0); the pointer is parked away from the edge-pan zone (0.130.0); the fog check waits for the sight fade (`SIGHT_FADE.ms`).
- military: unit cards = `Object.keys(UNIT_TYPES)`; Knight blocked by kit, Light Cavalry by horse (0.143.16); Swordsman blocked by Light Armor, not by Combat level (0.148.1).
- wheelwright: the fixture adds food and Gold; without them the Hauler struck and left during the 300 s of work (needs, 0.123.0). No assertion changed.
- stables: the horse must stand on one of the building's own 48 tiles (6 × 8 since 0.120.0), not in a literal 5 × 5.
- pavement: Area is the default mode (0.127.0); the script picks Line before the line drag.
- event-feed: Royal tasks are hidden while the start guide runs; the order is checked with the guide on (three items) and off (four items).
- zoom: maximum zoom is `MAX_ZOOM` (3.2, 0.143.10); the King moves by select + right click (0.126.0); window 860 px high so the zoom floor stays at the tested value.
- minerals: counts from `MINERAL_DEPOSITS` (one large deposit per family); the remembered state also carries `look`.
- forestry: 200 initial trees plus lone oaks minus trees removed beside grand oaks; a bounded check from the generator's data, since the exact number would need a copy of the generator.
- `fog-smoke.mjs:15` reads the seam pixel with Phaser's `renderer.snapshotPixel` (the 2D context is null under WebGL, the default since 0.138.5); used by `--zoom` and `--fog`.

## Save/Load impact
None.

## Testing
On the final 0.151.4 build, `node scripts/browser-smoke.mjs --base=/Newgame/ --current-only --<name>` PASS for `ledger`, `smelting`, `military`, `wheelwright`, `stables`, `zoom`, `minerals`, `forestry` and `event-feed` (three or four browsers in parallel). `pavement` does NOT pass: see the notes. `npm test` 1547 / 1547.

## Notes for the next agent
- `--pavement` still fails after the stale default-mode check was repaired: `pavement-smoke.mjs:30` (after a Load in the middle of the work the road is not fully paved within 120 s; four runs in a row, also on the unchanged 0.151.3 game code) and once `:44` (one more tile was paved between the snapshot and the comparison after Load, a race in the script). Whether line 30 is a slow Builder / Hauler after Load or a real fault was not found out.
- `--fog` still fails at `fog-smoke.mjs:65`: it expects the King to set out after a left click; since 0.126.0 that is select + right click. Not repaired here.
- `stables` once timed out in `supplyAndBuild` before this work and did not reproduce; if it returns on CI it is the King's carrying time under load.
- `--full` and the Studio smoke were not run here.
