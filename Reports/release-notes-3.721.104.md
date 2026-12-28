# TRG Prime 3.721.104 — an affliction the Gamesmaster begins (R-0176)

28 December 2026. No migration, no compendium changes. The schema version stays at 3.721.95.

## R-0176

An incubation such as Lycanthropy's "until full moon" cannot be counted, so the affliction waits for the Gamesmaster. The chat card said to begin it from the affliction's card, but nothing on the sheet did.

- A play button beside the affliction, for the Gamesmaster only, begins it at the stage the exposure save chose. It lays that stage's conditions, sets its next save and starts its duration, exactly as when the clock ends an incubation.
- It is shown only for an affliction that has been caught and whose incubation the clock is not counting.
- A caught affliction reads "Incubating"; the copy an exposure is made from still reads "Ready to Apply".

## Live

Foundry v14 build 367, world "Test", 28 December 2026, as Testing Dude, the four changed files over the installed 3.721.103:

- Lycanthropy from the compendium, exposure failed: "Incubating", with the button. Pressed: Stage 1 and its card.
- A disease of three stages, "until new moon", exposure fumbled: the button began Stage 2, Sickened 2 was laid, the next save and the five-minute end were both set from then. A second call did nothing.
- One incubating for 1 hour: "Incubating", no button. One not yet caught: "Ready to Apply", no button.
- NOT tested live: a player's view of the sheet (the button is drawn for the Gamesmaster only, and refuses anyone else).

## Checks

- `verify:names`, `verify:callers` and `verify:self` pass.
- `verify-fixes-3721-104` (12 checks) passes; `mutate-fixes-3721-104`: all 8 mutations caught.
- All 519 per-rule verify files pass, `verify-checks-read-source` included.
- Mutation files: the 159 that name afflictions or the actor sheet, or carry the version, all pass. The others were not run again; `mutate-fixes-3685-3b` and `mutate-checks-read-source` were left out for their length.
