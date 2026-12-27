# TRG Prime 3.721.101 — a weapon group as a defence, and "mundane" as an Immunity and a Weakness (R-0170)

27 December 2026. No migration, no compendium changes. The schema version stays at 3.721.95.

## R-0170

TRG Prime Codex 3.17, Chapter 10, Creature-Specific Cost Anchors, prints five scopes of Resistance, Immunity and Weakness. The Codex module's Creature Builder could offer four, because the core applied nothing for "One weapon group". Graham, 27 December 2026, asked for the core to apply it ("Yes please").

- **New:** a weapon group written on any of a creature's three defence lines is read (`defenceWeaponGroup` in `module/defences.mjs`: the group's name, its plural, or with "weapons") and applied in `resolveDamagePacket` to a Strike whose weapon is of that group. Resistance halves, Immunity prevents, Weakness adds half. A weapon of two groups ("Hammer/Pick") is of each. A material that overcomes the creature's Resistance ("mundane (silver)") overcomes a weapon-group Resistance as well. A feat that ignores Resistance in melee ignores it too.
- **Found on the way and fixed:** "mundane" was applied as a Resistance only. On the Immunities line it resolved and did nothing (only the word "non-magical" was read); on the Weaknesses line "mundane" and "magic" resolved and were dropped. Chapter 10 has one scope, "All mundane attacks", for all three, so the word now means the same on each line.
- **Not changed:** damage that is not a weapon's carries no weapon group, so a weapon-group defence never fires on a spell, Bleeding, Recurring Damage or the Apply Damage dialog. Resistance to "mundane" is as it was.
- **Published creatures:** none of the 294 creatures of Fiends & Fables Prime 0.50.6 has a weapon group on any line, or "mundane" or "magic" on its Immunities or Weaknesses line, so none changes (scanned with the new reader).
