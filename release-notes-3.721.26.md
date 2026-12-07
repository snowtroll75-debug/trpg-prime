# TRG Prime 3.721.26 — 7 December 2026

Openings for gear a sourcebook prints, approved by Graham on 7 December 2026 (R-0079). Contains 3.721.25. With the core alone nothing at the table changes: no core item or material declares any of them.

## An armour's DR against one damage type

Echoes of Steel's Forgeplate prints "Bludgeoning DR +2" in its table row, and its Insulated and Flame Resistant armours carry the Core Rulebook's traits (+1 DR against electricity, +1 against fire) as printed traits, not as modifications bought at crafting. The core applied a typed DR only through a superior trait, which also raises the item's level.

`flags.trg-prime.drByType = { bludgeoning: 2 }` on an armour item. `effectiveArmourDR(item, damageType)` adds it to what the item's material and superior traits give against that type. The item's level and price are untouched.

A material may say the same of every armour made from it: `armourDrByType: { bludgeoning: 1 }` (Hornstone).

## A material that multiplies a shield's HP alone

Giantbone: "Shields double their HP." `hpMultiplier` is read for armour as well, so it could not say this. `shieldHpMultiplier: 2` is read for shields only.

## Armour Rending from a weapon's material

Giantbone weapons, as ruled by Graham on 7 December 2026: the material "increases any AR on the weapon by 1". A granted "AR 1" trait could not do that: a weapon that prints AR keeps its own figure. `weaponArmourRending: 1` on the material is added to the weapon's AR on a Strike, after quality has scaled the weapon's own, as ammunition's and a declared rending are. A weapon with no AR has that much.

## A shield's own Versatile bash

The Targe: "When used to shield bash, it gains the versatile-s trait." The core's bash offered a second damage type only for Spikes. `flags.trg-prime.bashVersatile = "slashing"` on a shield adds that type to the choice; the card names the shield when Spikes is not the reason.

Files: `item-quality.mjs` (`typedDR`, `materialArmourRending`, `computeArmourModifiers`, `computeShieldModifiers`), `items.mjs` (`effectiveArmourDR`), `combat/shield-bash.mjs`, `combat/action-workflow.mjs`, `combat/attack-workflow.mjs`, `module-api.mjs` (the comment on `registerMaterial`).

## Testing

TESTING_PLACEHOLDER
