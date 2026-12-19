# TRG Prime 3.721.10: three openings for Echoes of Steel's Warmage

4 December 2026. Branch `fix/echoes-block5-seams`, on top of 3.721.9 (`fix/echoes-block4-seams`). R-0063.

- **Install over 3.721.9.** No migration, no pack change.
- **Nothing changes at the table with the core alone.** Each opening does nothing until a module declares or registers it. Echoes of Steel 0.7.0 uses all three.
- **Companion modules:** none needs an update.
- **Not yet run in Foundry, and not installed.** Waiting on Graham's approval.

## New for sourcebooks

Asked for by Graham on 4 December 2026 ("Yes please"), for Echoes of Steel's Block 5.

### 1. A repertoire limited to named schools

- **Why:** the Warmage, "You may only select Warmage spells belonging to one of the following schools: Alteration, Invocation, Warding". A repertoire could be limited to a tradition and one category (the Ranger's utility spells), not to a school. A school is a trait in this system.
- **How:** `flags.trg-prime.repertoire.traitsAny = ["Alteration", "Invocation", "Warding"]` on the class item (or the actor). The class's repertoire picks and swaps offer only spells carrying one of those traits, and the pick's title names them ("of the Alteration, Invocation or Warding school").
- **Limits:** only the class's own picks and swaps. Spells from a race, a feat, an item or another class are untouched.

### 2. Casting rules for one class's spells

- **Why:** Battle Casting, "For the purposes of casting your Warmage spells, light and medium armour are not considered prohibited armour for arcane spellcasting … while wielding your Arcane Armament, when you use Defensive Casting, the Spell Casting DC is increased by only +2 instead of becoming Very Hard (+5)". Arcane casting prohibited every armour piece, and nothing was scoped to one class's spells.
- **How:** `flags.trg-prime.classCasting = { class, label, armourAllowed, defensiveDcAdd, defensiveNeedsFocus }` on an ability or an effect. For a spell cast through that class:
  - worn armour of the named tiers is not prohibited (a helmet or greaves by the tier the system gives it), and the card says so at +0;
  - Defensive Casting costs `defensiveDcAdd` instead of +5, with `defensiveNeedsFocus` only while the casting focus is in hand. The prompt shows the price. The cheapest of this and any other applies.
- **A class's spell** is its repertoire pick, or a specialist spell of that class however learnt. Never an innate or item cast.

### 3. Secondary damage offered after a Strike's blow lands

- **Why:** Arcane Impact, "After the attack has successfully inflicted HP damage, you may expend an amount of PP … The additional damage is treated as secondary damage". Every secondary packet (runes, spell riders, ammunition) was known before the blow.
- **How:** `registerStrikeSecondaryOffer(key, offer)`. Once a Strike's main damage has landed and HP damage was taken, each offer is awaited on the attacking client with `{ attacker, target, weapon, damageTaken, critical, melee, attackForm, damageType, damageCase }`. It may ask the player. It answers `{ packets: [{ dice, type, label, mundane }], line }` or null. The packets join the Strike's own secondary damage and are rolled, met against the target's defences and the struck location's DR, applied and told to `trgPrimeSecondaryDamage`, as a rune's are. Magical unless `mundane: true`.
- **Limits:** asked once per Strike, not in stasis, and not when the Strike's damage was replaced by a flat figure. A malformed packet is dropped.

## Found, not changed

- **The warp chooser sells a bonus warp one purchase too many** when the spell's own bonus counts toward the printed maximum. It allows `bonusMax ÷ bonusValue` purchases, but `warpedBonusValue` caps the total, which includes the spell's bonus. Bless's "+1 (max +4)" from its printed +1 sells four purchases; three reach +4, and the fourth is paid for and adds nothing. 22 core spells, among them Bless, Aid, Divine Favour, Resistance and Radiant Aegis. A question for Graham.

## Testing

- `verify-fixes-3721-10`: 45 checks. `mutate-fixes-3721-10`: 59 mutations, all caught.
- The per-rule battery: 426 verify files pass, none fails (two meta-checks skipped as always).
- Pinned text brought up to date for the changed lines: `verify-chapter6-gear-161-170` (B2e), `verify-unliving-mechanisms` (G4), `mutate-thorns` (W5), `mutate-unliving-mechanisms`. The version pin moved to 3.721.10 in the files that carry one.
- Mutation files run, all caught: `mutate-casting-dc` (21), `mutate-classes` (79), `mutate-module-classes` (13), `mutate-chapter6-gear-181-190` (73), `mutate-chapter7-combat-191-200` (112), `mutate-chapter9-231-240` (79), `mutate-spell-attack-bonus` (17), `mutate-song-and-dance` (27), `mutate-thorns` (28), `mutate-unliving-mechanisms` (46), `mutate-block5-core` (58), `mutate-block6-core` (49), `mutate-block10-core` (80), `mutate-ea-block2-core` (50), `mutate-ea-block2b-core` (60), `mutate-ea-block3a-core` (66), `mutate-ea-block6a-core` (96), `mutate-ea-block6d-core` (154), `mutate-fixes-3721-9` (65).
- `mutate-ea-block6a-core` had one anchor left behind by 3.721.8 (the `castRiderPP` call gained `innateLevel, poolPP`); the anchor is brought up to date and the mutation is caught. A harness repair only.
- Echoes of Steel's own harness, run against this core: verify-block1 to 5 and mutate-block1 to 5 pass (see its 0.7.0 release notes).
