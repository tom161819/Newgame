# m-jazyk-notices – Notices and the part of the day follow a language switch

## What and why
Found on 31 Dec 2026 by the `--i18n` smoke run after the in-game language step: after Settings → Czech → English the Notices category buttons ("Stavba", "Výroba"), the open notice texts and the part of the day beside the clock ("Den") stayed Czech in an English game. The changelog of the in-game language switch promises that HUD texts change at once.

## Files and systems
- `src/ui/NoticesPanel.js`: `render()` already translates everything; it now also runs on `onLanguageChange`. `unsubscribe` drops both listeners.
- `src/ui/NightControls.js`: the label is written only when the part of the day changes (`dataset.part`); a language change clears that mark and calls `update()`. `destroy()` drops the listener.
- `scripts/i18n-smoke.mjs`: checks both in Czech and back in English.

## Implementation decisions
The existing pattern (`Minimap`, `DevBalancePanel`, `NightSpeedTip`): subscribe in the constructor, unsubscribe in `destroy`. No new i18n keys.

## Save/Load impact
SAVE_VERSION unchanged (67).

## Testing
`npm test` 1547 / 1547; `npm run smoke -- --base=/Newgame/ --current-only --i18n` PASS (with the two new checks); base scenario PASS.

## Notes for the next agent
A notice text is rebuilt from the issue on every render, so nothing stores translated text. Other panels that cache a label by a `dataset` mark may have the same fault; none was seen in the `--i18n` body checks.
