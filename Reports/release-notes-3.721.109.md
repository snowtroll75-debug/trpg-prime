# TRG Prime 3.721.109 — a sourcebook's casting archetype (R-0182)

28 December 2026. No migration, no compendium changes. The schema version stays at 3.721.95.

- `registerArchetypeCasting(name, { tradition, dailyCantrips, printed })`: an archetype from a sourcebook prepares its cantrips each day as the core's Priest does, with the card on the Magic tab, the line at daily preparation, and Spellcraft casts on the tradition's ability. The tradition may be "any"; each spell is then cast on its own tradition's ability, the best one when it has several and the caster's own is not among them. A character with no tradition of their own always has the best.
- The core's four archetypes are unchanged and cannot be replaced.
- Dreams & Shadows 1.0.2 uses it for the Mentalist and the Dabbler.

## Live

Foundry v14 build 367, world "Test", 28 December 2026, with Dreams & Shadows 1.0.2, as PC Tester on a Fighter with Charisma +3 and Intelligence 0. Mentalist: 28 ethereal cantrips from every sourcebook offered; two prepared; one cast; Spellcraft +3 on the sheet; cleared and prepared again on the Magic tab; gone with the feat. Dabbler: 50 cantrips of any tradition offered; Ghost Sound (arcane, ethereal) rolled on Intelligence +0 at first, because the field defaults to it, and after the correction on Charisma +3, named on the card.

## Checks

- `verify:names`, `verify:callers` and `verify:self` pass.
- `verify-fixes-3721-109` (17 checks) passes; `mutate-fixes-3721-109`: all 9 mutations caught.
- All the other per-rule verify files passed before that last correction, and those that read the files it touched were run again after it, `verify-checks-read-source` apart, which was not run.
- No other mutation file quotes a line this release changes; they were not run again.
