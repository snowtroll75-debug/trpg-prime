# TRG Prime 3.721.31 — a weapon rule's base dice, read at the hit

8 December 2026. One repair, found in the live test of Echoes of Steel Block 11a and approved by Graham the same day ("Please fix spellshot"). Contains 3.721.30.

## R-0087 — a weapon rule's extra base dice were read too early

A module's weapon rule (`registerWeaponEnhancement`) may answer `baseDice`: extra dice of the weapon's own base damage. The Strike asked the rules once, as it began, and kept that answer. Its flat damage and its extra packets were asked for again where the damage is made; the base dice were not.

Echoes of Steel's Spellshot rune spends PP "when you make an attack action with the weapon" for one to four more base dice. The question is asked at the attack roll, which comes after the Strike has begun. In the live test it asked, took 4 PP and said so on the card, and the damage was 7d6, the same as without it.

**Now:** when the Strike hits, the rules are asked again and that answer's base dice, and the lines that say them, are the ones used. Nothing else is taken from the second answer: the traits a rule grants, its thrown range and its rule for firing while engaged shape the attack and are still read once.

**Not changed:** a rule that answers the same both times. Minoth Horns on a Charge and Giant's Reach, the two core users of this, answer from the Strike's own facts and are unaffected.

## Testing

TESTING_PLACEHOLDER
