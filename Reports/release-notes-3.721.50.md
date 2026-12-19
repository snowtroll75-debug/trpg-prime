# TRG Prime 3.721.50 — the Mindweaver's seams

13 December 2026. R-0111. For Dreams & Shadows Block 5 (the Mindweaver and its Psychic Awakenings), on Graham's rulings Q1–Q12 of the same day. No migration; everything here is read only when a feature declares it.

## A feature replaces its class's columns (D7)

`flags.trg-prime.progressionOverride = { class: "Mindweaver", label: "Undying", rows: [{ level, bab, bdb, pp, bsb, … }] }` on a feat or a live ability. Every column a row names replaces the class's own row (BAB, BDB, the saves, Caster Level, PP, BSB, bonus feats); the rest stay the class's. Matched on the row's level; past the last row, the highest below. Applied where the class's row is resolved (`class-derive.mjs`), before class magic and everything else reads it. The resolved progression carries `overriddenBy`. The Undying Mindweaver's table (Appendix): BAB, BDB and BSB Secondary, PP 3 a level, Caster Level unchanged (Graham's Q1).

## A paid tickbox (D9)

A conditional may declare `cost: { pp: 1 }`. Such a row is always asked (never automatic). When it is ticked, in the check dialog or the small pre-roll prompt, it is paid from the character's PP before the roll; a row the character cannot pay for is not applied, and a notice says so. `applyConditionalSelections(rows, ids, { pp })` takes the rows in order while the budget lasts and returns `paid` and `refused`; `dice/conditional-costs.mjs` pays. Undying Training's "spend 1 PP before rolling to use Charisma in place of the normal ability score" is a row with `valueFrom: "charisma-strength"` (and one for Dexterity) and this cost.

## A feature grants proficiency (D10)

`flags.trg-prime.proficiencyGrant = { label, weaponCategories: ["Martial"], weaponNames, weaponGroups, armourCategories, otherTiers, shieldCategories }` on a feat, a live ability or an enabled effect. Read beside the feat table in `proficiencyProfile` (`declaredProficiencyGrants`). Undying Training: "You gain proficiency with all martial weapons."

## A weapon's own damage ability (D11)

`flags.trg-prime.damageAbility = "charisma"` on a weapon: its damage uses that ability in place of Strength, higher or lower ("not may"), read before the declared melee abilities (`weaponDamageAbility`, `combat/melee-ability.mjs`). Metamorphosis' claw or bite: "damage bonus based upon Charisma rather than Strength".

## The Resonance suppressor knows the cast (E5)

A suppressor registered with `registerResonanceSuppressor` is now asked with `{ actor, reason, trigger, pp, cast, highMagic }`: `trigger` is "chaos" for a Chaos result on the casting check; `pp` the cast's total after warps; `cast` its facts (spellName, spellUuid, innate, itemCast …). Wild Psion replaces a PP 2+ Mindweaver spell's Chaos event with the Psychic Surge table.

## A physical ability score chosen at the cast (D12)

A bonus row may declare `chooseFrom: "physical"` (Strength, Dexterity or Constitution), beside Wits' `chooseFrom: "mental"`: the caster picks when casting, and a `choiceExtra` warp adds a pick. Body: "a +1-status bonus to any one physical ability score (Str, Dex or Con), selected when casting".

## A spell bonus sized by the caster's ability score (D13)

A bonus row may declare `valueFrom: { ability: "charisma", times: 5 }` in place of a fixed `value`: the applier reads the caster's total for that ability and multiplies it (`magic/scaled-bonus.mjs`). A row without it is untouched; an unknown ability is refused, not read as 0. Precognition: "add your Charisma ability score x5 to your Initiative value".

## A cast cost modifier may add PP (D14)

`registerCastCostModifier`'s `modify(ctx)` may now answer a positive `ppDelta`: it is added to what is paid (a surcharge), after the discounts, and named on the card. Payment only, as the discounts are. Dreams & Shadows' Psychic Surge 18: "every spell you cast costs an additional 1d4 PP". Found in the live test of 14 December 2026: the register only took PP off.

## Two modules' Use buttons of the same name (D15)

`registerFeatAutomation`'s entry may declare `sourceClass`. Two registrations of one name are now kept side by side instead of the second silently replacing the first, and the Use picks the entry whose `sourceClass` is the item's, else the last undeclared one. Found in the live test of 14 December 2026: Echoes of Steel's Warmage and Dreams & Shadows' Nightblade both have "Specialist Spells", and the Nightblade's Use offered the Warmage's spells.

## Verification

See the CHANGELOG entry and R-0111.
