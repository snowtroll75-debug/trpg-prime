# TRG Prime 3.721.27 — 7 December 2026

Two repairs asked for by Graham on 7 December 2026 (R-0080, R-0081). Contains 3.721.26.

## A weapon in more than one group

Echoes of Steel's Iron Fang prints its group as "Polearm/Spear". Graham: "Both." Until now every rule that asked whether a weapon was of a group compared its one `system.group` string for equality, so a weapon printed with two belonged to neither.

A weapon's `system.group` may now name several groups, separated by "/", and the weapon is in each. The question is asked in one place, `module/weapon-groups.mjs` (`weaponGroupsOf`, `inWeaponGroup`, `inAnyWeaponGroup`), by:

- proficiency by group, by a group rule, by a group-and-size rule and by a favoured weapon that names a group (`proficiency-rules.mjs`, `divine-aspect.mjs`);
- Weapon Focus, Weapon Mastery, Weapon Specialisation, Improved Critical and Weapon Exemplar (the better pick where both groups are picked);
- the Archer's bow, the bow's fumble rider, Skewering Strikes' spear, Knife Fighter's knife, The Bigger They Are;
- conditionals scoped by `attackGroups`, and so declared rending and declared damage;
- racial attack bonuses keyed to groups, declared ranged abilities, bow-casting, weapons that carry unarmed abilities, and sheathed weapons by group.

A weapon with one group, which is every weapon the core ships, reads exactly as it did. What a fired weapon draws on is unchanged: its `ammunitionFamily`, or its group as written.

## A material's weight did not reach weapons

Seen in the live test of Echoes of Steel 0.14.1: a Hornstone weapon ("weigh 25% more") weighed what a steel one does. The same was true of the core's own Mithril, Silver and Alchemical Silver ("-50% weight"). Armour and shields summed a material's `weightPercent`; a weapon's modifiers never carried it.

`computeWeaponModifiers` now carries `weightPercent`, which `computeItemWeight` already read. Eaog's `armourWeightPercent` stays armour's alone. The weight is set when an item is customised, so a weapon already customised keeps the weight it has until it is customised or refreshed again.

Files: `weapon-groups.mjs` (new), `conditionals.mjs`, `proficiency-rules.mjs`, `divine-aspect.mjs`, `fighter.mjs`, `feats.mjs`, `bow-casting.mjs`, `item-quality.mjs`, `combat/attack-workflow.mjs`, `combat/attack.mjs`, `combat/melee-ability.mjs`, `combat/sheathed.mjs`, `combat/fumble-riders-workflow.mjs`, `combat/unarmed-profile.mjs`, `combat/action-feats-workflow.mjs`.

## Testing

TESTING_PLACEHOLDER
