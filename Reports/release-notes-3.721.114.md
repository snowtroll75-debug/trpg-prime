# TRG Prime 3.721.114 — standing rules in the Casting DC (R-0191), and a Specialist Spell's Spell Concentration (R-0192)

29 December 2026. No migration, no compendium changes. The schema version stays at 3.721.95.

**Standing rules.** Some rules change the Casting DC and are known before the spell is cast. They were applied as the opposite bonus or penalty on the roll, so the Casting DC on the last box left them out. They are now parts of the DC, named beneath it and on the card. No result changes.

- Eldritch Arts 0.19.3: Ley Bond and Ley Line Connection (-1 on High Magic), High Mage's Focus (-2), Null Aura (+ the bearer's class bonus).
- Dreams & Shadows 1.0.4: Eclectic Cadence (-1), Specialist Curiosity.
- A ritual's check takes them the same way.
- Resonant Defiance and Arcane Feedback are reactions chosen after Cast is pressed, so they stay on the roll.

**A Specialist Spell's Spell Concentration.** The check is made against the reduced DC, 5 lower, as the casting itself is: for a casting struck during its extra time, and for one being sustained. A spell already being sustained when you update keeps the DC it was cast with.

**For modules.** `registerCastingDCRule(key, rule(ctx))` returns `{ label, value }` or a list. It is asked before the box opens, of a cast that may be cancelled, so it must only read. An older core has no such function: register the rule as a spell-check gate there.

## Live

Test world, 29 December 2026, with Eldritch Arts 0.19.3 and Dreams & Shadows 1.0.4, on a copy of an 8th-level Archmage.

- Ley Bond: Cure at 2 PP opened at DC 13, "Ley Bond -1" named.
- Bless as a Specialist Spell, with Null Aura (+3), Ley Bond (-1) and High Mage's Focus (-2): the box, the card, its footer and the roll all said DC 9.
- Struck while sustaining it: Spell Concentration opened at DC 9; its Casting DC for countering stayed 14. Struck while casting it with extra time: the card offered Spell Concentration at DC 9.
- Specialist Curiosity (+2) and Eclectic Cadence (-1): both named and counted.
