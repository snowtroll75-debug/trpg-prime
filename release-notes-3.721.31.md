# TRG Prime 3.721.31 — a weapon rule's base dice, read at the hit

8 December 2026. One repair, found in the live test of Echoes of Steel Block 11a and approved by Graham the same day ("Please fix spellshot"). Contains 3.721.30.

## R-0087 — a weapon rule's extra base dice were read too early

A module's weapon rule (`registerWeaponEnhancement`) may answer `baseDice`: extra dice of the weapon's own base damage. The Strike asked the rules once, as it began, and kept that answer. Its flat damage and its extra packets were asked for again where the damage is made; the base dice were not.

Echoes of Steel's Spellshot rune spends PP "when you make an attack action with the weapon" for one to four more base dice. The question is asked at the attack roll, which comes after the Strike has begun. In the live test it asked, took 4 PP and said so on the card, and the damage was 7d6, the same as without it.

**Now:** when the Strike hits, the rules are asked again and that answer's base dice, and the lines that say them, are the ones used. Nothing else is taken from the second answer: the traits a rule grants, its thrown range and its rule for firing while engaged shape the attack and are still read once.

**Not changed:** a rule that answers the same both times. Minoth Horns on a Charge and Giant's Reach, the two core users of this, answer from the Strike's own facts and are unaffected.

## Testing

- verify-fixes-3721-31: 11 checks, all pass. mutate-fixes-3721-31: 15 mutations, all caught.
- Full battery: all 449 verify files and the 182 mutation files that touch what this version changed, all pass. Files that read the attack workflow were run on the final commit (f09184f); the rest on earlier commits of this branch, which differ only in the attack workflow and this version's own check.
- Three older source pins (verify-item-fixes-3626-1, verify-chapter6-gear-151-160, verify-damage-riders) failed on the first placements. The new code was moved each time; the pins were not changed.
- **Live, in the Test world, 8 December 2026** (installed: system.json, package.json, module/combat/attack-workflow.mjs). Echoes of Steel's Spellshot II on an Expert longbow, three Deadly critical hits on the same target: declined, 7d8+7 + 2; taken, PP 40 to 36, **9d8+9 + 2** with "Spellshot: +2 dice of the weapon's base damage"; declined, 7d8+7 + 2. A Short Sword with no weapon rules rolled its usual 7d6. The world was restored afterwards.
