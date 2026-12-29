# TRG Prime 3.721.113 — the Casting DC on the last box (R-0190)

29 December 2026. No migration, no compendium changes. The schema version stays at 3.721.95. No rule changes.

- The Casting Conditions box, the last before a spell is cast, says the **Casting DC** above its Cast button, after every modifier. Beneath it is what makes it: the PP's own DC, then each part (Overcast, armour, Defensive Casting, metamagic, High Magic, a class's or feat's, and the rest).
- It follows the ticks: Defensive Casting at your own price for it, a reagent, a sourcebook's casting option.
- A **Specialist Spell** is Very Easy, so 5 less. The box says the DC the roll is read against, with that taken off. The chat card's first line, and the card of a cast given extra time, now say that DC too ("Specialist Spell — Very Easy -5"); they named the DC before it, beside a footer that had it right.
- The situational penalties on the box (interference, motion, weather, a target in melee) and extra casting time change your roll, not the DC, so they do not move it.
- Casts that do not show the box (innate, from an item, an unpenalised cantrip) have no Casting DC. A ritual's check is rolled before the box, so none is said there.

**For modules.** A `registerCastOption` offer may say `castingDC`, what its `apply` will answer, so the box can count it. Echoes of Steel 0.22.5 (Magic Conduit) and Eldritch Arts 0.19.2 (Spell Trickery, Runic Overload, the Rod of the Binding Seal) do.

## Live

Test world, 29 December 2026, with Echoes of Steel 0.22.5 and Eldritch Arts 0.19.2, on a copy of an 8th-level Archmage with Eloquence.

- Cure, 2 PP: the box opened at DC 14; Defensive Casting made it 19 and Spell Trickery 21; interference did not move it. Cast, the card and the roll were read against 21.
- Cure warped to 6 PP: DC 20.
- A Specialist Spell: the box, the card's first line, its footer and the roll all said DC 7.
- A Specialist Spell given extra casting time: the box and the card both said DC 9.
