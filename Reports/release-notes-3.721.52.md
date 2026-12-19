# TRG Prime 3.721.52 — the Arcanist's note names the Spellbook

14 December 2026. R-0113. Graham: "Yes please correct the text." **The feats pack changes; one migration pass re-runs** (declared effect repairs on owned items).

## The Arcanist's note

3.721.51 moved the Arcanist's book into the core Spellbook item, but the feat's note still said the book was filled "from the Magic tab (Arcanist card)". It now reads:

> You are given a Spellbook: write its four arcane cantrips (and any levelled spells your caster feats add) into it from the Spellbook's own sheet — open it from your inventory or the Open Spellbook button. Each day, prepare two of THOSE four cantrips and memorise your feat spell slots from the book on the Magic tab (Arcanist — Memorisation card). …

The rest of the note (BSB, the class skill, Wizard (Adept) feats, Intelligence for Spellcraft) is unchanged.

- **The pack:** `tools/data-fixes.json` (`arcanist-note-spellbook`), applied to `packs/feats`.
- **Characters who already have the feat:** their copy of the note is rewritten by the effect-repairs migration pass (`EFFECT_REPAIRS`, `migrateOwnedEffectRepairs`), re-gated to 3.721.52, only where it still reads the old text.

Tests: `verify-fixes-3721-52`, `mutate-fixes-3721-52`.
