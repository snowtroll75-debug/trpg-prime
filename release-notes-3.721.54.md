# TRG Prime 3.721.54 — seams for Dreams & Shadows' archetypes (Block 7a)

15 December 2026. R-0115. For Dreams & Shadows 0.8.0. Graham: "Your recommendations for all…". **No migration; no compendium changes.** Nothing changes unless a module registers something.

- **A core feat a module revises is hidden from the feat pickers.** Dreams & Shadows' Language Master replaces the Core Rulebook's while the module is active (Graham's Q3): the pickers offer only the revision. A Language Master a character already owns is left alone; the GM may swap it.
- **Held at 0 HP.** A module's "when you would fall unconscious" offer may hold the creature up at 0 HP: it does not fall and does not gain Dying from that blow. Dreams & Shadows' Entity Control uses it: the entity takes over, with temporary HP, rather than letting you drop (Graham's Q6).

- **Flat precision damage with a weapon.** A module's weapon rule may add a fixed amount of precision damage to Strikes with that weapon. Dreams & Shadows' Knife Fighter uses it: 2 precision damage with a knife (found in the live test: the 2 was being dropped). No damage against creatures immune to precision; half against those that resist it.
- **Tokens that are not creatures.** A module may mark its own tokens as not creatures. Dreams & Shadows' Detached Shadow uses it (found in the live test): dragging the shadow is no longer a Stride costing the character's AP and Speed, an enemy's square no longer stops it, and it neither blocks anyone, provokes or makes opportunity attacks, nor flanks.

Details for module authors: `TRG_CORE_API_REFERENCE.md`, "Added in 3.721.54". Tests: `verify-fixes-3721-54`, `mutate-fixes-3721-54`.
