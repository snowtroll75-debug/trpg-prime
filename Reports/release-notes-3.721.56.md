# TRG Prime 3.721.56 — the Wondrous Item Builder, rebuilt

15 December 2026. R-0117. From Graham's to-do list, with the WONDROUS ITEMS section and the Wondrous Item Creation Guide; Graham's rulings: "I am happy with your recommendations". **No migration; no compendium changes.**

The prices were right; the items were not. Each ability's adjustments were a free list beside it, and only the price read them. Now you say what the ability is, and the price and the item both follow.

- **Saves:** tick the saves it covers. One or two saves are cheaper automatically, and the bonus goes to those saves only (a +2 Fortitude item is 2,000 gp, not 4,200).
- **Bonus type:** chosen for each ability. A type other than the printed one costs what the book says, and the bonus is applied as that type.
- **Narrow bonuses** apply only to what they cover. A bonus to one skill action (Sneak) or to saves against a trait (fear, poison…) is a tick-box on that roll, already ticked. DB against melee, ranged or spell attacks applies to those attacks only. A situational stat bonus, or a save bonus against something you describe, is offered as a tick-box for the table to judge.
- **Several ability scores** at the same bonus on one line, +2 levels for each extra one.
- **Who may use it:** a class, race, feat or trait. The bonus works for them alone.
- **Uses per day:** each Use turns the ability on for 1 minute; the uses renew at daily preparation. The item's Use button says how many are left.
- **Resistance (n)** is n damage types, and they work.
- **Off the table:** an ability whose adjusted level is below 1 or above 20 has no price and the item can't be built. It is no longer rounded to 1 or 20.
- **The screen:** one line per ability, showing only what that kind needs, with its level, price and how it was priced in words; add as many abilities as you like; name, slot, weight, usage, description, and "works without investment" (it must still be worn).
- **Edit build:** a wondrous item built in the builder has an Edit build button on its sheet, which reopens the builder on what it was built from. Items built before this release did not keep their build and must be built again to be edited.

Tests: `verify-fixes-3721-56`, `mutate-fixes-3721-56`.

## The Mental conditions (Graham's ruling, 15 December 2026)

Confused, Controlled, Dazed, Fixated, Fleeing and Frightened now carry the **mental** trait. Later sourcebooks' conditions are not covered yet. Modules ask through `game.trgPrime.modules.helpers.conditionHasTrait(id, "mental")`; Dreams & Shadows' Draw Out Affliction uses it to offer only the Mental conditions.
