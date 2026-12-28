# TRG Prime 3.721.111 — "+1 base" is the whole base damage (R-0185)

28 December 2026. No migration, no compendium changes. The schema version stays at 3.721.95. Includes 3.721.110.

- The bonus damage from BAB and from a critical is now the weapon's whole base damage for each step, as the Combat Damage Table ("+1 base") and the critical rules word it. Until now each step added one die.
- A greatsword (2d6) at BAB +6 rolls 4d6. A minor critical adds 2d6, a serious 4d6, a deadly 6d6.
- It changes only weapons with more than one base die. In the books: Greatsword, Scythe, Sunder's Edge; in Echoes of Steel the Reaver, Dark Reaver, Ironclad Arquebus, Gallows Pike and Ballista.
- A creature's printed Strike rolls what it did, critical included: its stored dice already allow for its printed total.
- "An additional die of base damage" (adamantine, Eaog, a rune) is still one die.
- A quality weapon's bonus for each die, and Quick Damage, count the dice now added.

## Live

Not yet run in Foundry.

## Checks

- `verify-fixes-3721-111` (21 checks) passes; `mutate-fixes-3721-111`: all 9 mutations caught.
- `verify:names` and `verify:callers` pass, and so do the 295 verify files that read the attack code, a creature's area or the release files. Three pinned the old lines and were re-anchored (`verify-block3-core`, `verify-chapter7-critical-201-210`, `verify-ea-block7-core`). The others were not run again.
