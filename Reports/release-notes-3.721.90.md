# TRG Prime 3.721.90 — the aura toggle reads a trait printed in the text (R-0152)

19 December 2026. No migration, no compendium changes.

Graham, 19 December 2026: "Okay I have just added a Marilith to the map and cannot turn aura off anywhere?"

- **Why:** the Marilith's Aura of Command prints "(aura, divinity, enchantment)" after its name, but the ability's Traits field was left blank, and the toggle from 3.721.89 looked only at that field.
- **Now:** when an ability or feat has a blank Traits field, the traits printed in brackets after its name in its text are read instead. The Marilith's Aura of Command and the Khavar's Aura of Paranoia get the toggle, including copies already on a map.
- Nothing else changes: an item with its Traits filled in is read exactly as before.
