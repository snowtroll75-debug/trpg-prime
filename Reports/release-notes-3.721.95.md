# TRG Prime 3.721.95 — a granted trait is no longer stored again at every save (R-0157)

23 December 2026. One migration; no compendium changes. Released at Graham's instruction, 23 December 2026 ("Yes make the traits fix").

Graham, 23 December 2026, of a character whose Creature Traits read "Vesperyn" 51 times: "why Vesperyn 51 times?"

- **Cause.** Some feats, races and abilities grant a trait with an effect that adds it to the Creature Traits line (the Pillars of Faith feat Vesperyn; Unliving; Half-Orc). The sheet's Creature Traits box showed the line with those already added, and the sheet saves the whole form whenever any field changes. Each save stored the granted trait, and the effect then added it again.
- **The box now holds what was typed.** What effects add is listed under it as "Also from effects", read only. Resistances, Immunities and Weaknesses have worked this way since 3.666.4; the traits line was left out of that fix.
- **Each trait reads once**, whatever is stored.
- **Migration.** The first time a Gamesmaster opens a world, each actor and unlinked token whose stored line holds a repeated trait is cleaned: the repeats go, and so does each trait an enabled effect on it still grants. A line with no repeat is left exactly as typed. The migration notice names each actor and how many entries it held.
- **Nothing is lost.** A character keeps every trait it had: the effect goes on granting it. Rules that read traits already took each one once, so play was not affected.
- **Compendium actors** are not migrated. One that was saved with copies is corrected the next time it is saved.

## Checks

