# TRG Prime 3.721.111 — "+1 base" is the whole base damage (R-0185)

28 December 2026. No migration, no compendium changes. The schema version stays at 3.721.95. Includes 3.721.110.

- The bonus damage from BAB and from a critical is now the weapon's whole base damage for each step, as the Combat Damage Table ("+1 base") and the critical rules word it. Until now each step added one die.
- A greatsword (2d6) at BAB +6 rolls 4d6. A minor critical adds 2d6, a serious 4d6, a deadly 6d6.
- It changes only weapons with more than one base die. In the books: Greatsword, Scythe, Sunder's Edge; in Echoes of Steel the Reaver, Dark Reaver, Ironclad Arquebus, Gallows Pike and Ballista.
- A creature's printed Strike rolls its printed damage, as before. Its critical now adds its whole base: a Fire Giant's greatsword (6d6 at BAB +14, a base of 2d6) adds 2d6, 4d6 or 6d6. Where the printed dice do not divide evenly (Athach, Snow Troll, Titan, Triclops) the base is rounded down, which leaves their criticals as they were.
- A spell whose damage takes the weapon's place adds its own Base Damage on a critical, or nothing if it has none. Spirit Arrow's is 1d6, so it is as it was.
- "An additional die of base damage" (adamantine, Eaog, a rune) is still one die.
- A quality weapon's bonus for each die, and Quick Damage, count the dice now added.

## Live

World "Test", 28 December 2026, dice fixed for the test; the characters' rolls as PC Tester, the creatures' as the Gamesmaster.

- A 6th-level Fighter, BAB +6. Greatsword: hit 4d6, minor 6d6, serious 8d6, deadly 10d6; the damage button's serious 8d6. Scythe (2d8): hit 4d8, minor 6d8. Broadsword (1d8): minor 3d8, serious 4d8, as before.
- Fire Giant's greatsword, BAB +14: hit 6d6+3, minor 8d6+3, serious 10d6+3, deadly 12d6+3. Bugbear's greatsword, BAB +2: minor 4d6. Titan's Slam, BAB +15: minor 5d20.
- Spirit Arrow (Base Damage 1d6): minor 7d6. A copy with no Base Damage: 6d6.
- Found there and corrected: the attack card said "+1 bonus damage dice" of a greatsword's critical. It now says the critical "adds the base damage once more" (twice, 3 times).

## Checks

- `verify-fixes-3721-111` (27 checks) passes; `mutate-fixes-3721-111`: all 12 mutations caught.
- `verify:names` and `verify:callers` pass, and so do the 367 verify files that read the attack code, the riders, the spell effects, a creature's area or the release files. `verify-block3-core`, `verify-chapter7-critical-201-210` and `verify-ea-block7-core` pinned the old lines and were re-anchored. The others were not run again.
