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

`verify-fixes-3721-27` (35 checks) and `mutate-fixes-3721-27` (43 mutations, all caught). All 445 verify files pass. The 168 mutation files that name a changed file pass, the two longest (`mutate-checks-read-source`, `mutate-fixes-3685-3b`) on a second run: the first was lost when the workspace restarted under it.

One verify pin (`verify-chapter8-221-230` L1) and seven mutation anchors compared `system.group` for equality in the old words; they were re-seated on the new ones in a follow-up commit, each with a note.

**Run in Foundry as GM (7 December 2026, Test world, with Echoes of Steel 0.14.2):** an Iron Fang, group "Polearm/Spear", took Weapon Focus's +1 class bonus on its attack card when the focus was recorded for Spear, and again when recorded for Polearm, and not for Sword; a Hornstone Talion weighed 3.75 lbs in the customise dialog (3 before); a Mithril Sabre 1 lb (2 before).

**Not run live:** proficiency by group from a class that grants only one of the two; Weapon Specialisation, Weapon Exemplar and Improved Critical on a two-group weapon; anything as a player.
