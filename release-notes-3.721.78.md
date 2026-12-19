# TRG Prime 3.721.78 — a weapon's rune bonus no longer climbs (R-0140)

19 December 2026. No migration, no compendium changes.

Graham, 19 December 2026: a weapon with a Potency I rune reached +6 item bonus to attack during a session.

- **The cause:** the system works out a weapon's attack bonus as what was entered plus its runes. The item sheet's Attack Bonus box showed that total, and the sheet saves every box whenever anything on it changes. So each save of the weapon's sheet stored the total as the entered bonus, and the rune was added on top again: +1, +2 … +6 after five saves.
- **The fix:** the box shows and saves only the entered bonus. Under it: "+1 from runes: +1 in all".
- **The same fix** for two other boxes worked out the same way: a companion's natural attack grown by size (its Damage box shows the printed damage, with the grown damage under it), and a natural attack's Equipped box ("always ready").
- **A weapon that has already climbed** keeps its inflated bonus, because it cannot be told apart from one a GM entered on purpose. Open its sheet: the box now shows the stored extra (5 for the weapon seen at +6). Set it back to 0 for a weapon from the compendium.
