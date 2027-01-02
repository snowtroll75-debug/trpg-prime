# TRG Prime — Changelog

The full notes for every release are in `release-notes-<version>.md` beside this file; this changelog summarises from 3.697.0 onward.

## 3.721.138 — 2 January 2027: runes bought on their own

Full notes in `Reports/release-notes-3.721.138.md` (R-0216).

- **Runes for weapons, armour and shields can be bought on their own** (Graham, 2 January 2027), with a Rune button beside the weapons and the armour on the Items tab. The rune comes on a Runestone: its printed price, and 80 gp for the stone unless you carry an empty one.
- **Transfer Runes checks what the rune is for.** An armour rune no longer goes on a weapon, nor a weapon's Potency on a shield.
- **A rune on ammunition cannot be transferred off it.**
- **The same rune twice, or a second Potency, destroys the first,** as printed. Transfer Runes left both on the item.

## 3.721.137 — 2 January 2027: the Custom Spellbook

Full notes in `Reports/release-notes-3.721.137.md` (R-0215).

- **A new item, the Custom Spellbook** (Graham, 2 January 2027), in the gear compendium. It is written in one tradition (Arcane, Divinity, Ethereal or Verdant) or in High Magic, which takes them all.
- **Its spells cannot be memorised.** They can be learned from it into a caster's own spell book with Learn a Spell, if the spell is of their tradition.

## 3.721.136 — 30 December 2026: an Export to PDF button

Full notes in `Reports/release-notes-3.721.136.md` (R-0214).

- **An Export to PDF button on the character sheet** (Graham, 30 December 2026), beside the Level and the Rest button at the top, on every tab. It does what the Export Character Sheet macro does. Shown on characters, to whoever owns them; an NPC is exported with the macro.
- **On a narrow sheet the character's name has a line of its own.** The buttons beside it had cut it short.

## 3.721.135 — 30 December 2026: the character sheet as a PDF

Full notes in `Reports/release-notes-3.721.135.md` (R-0213).

- **A new macro, Export Character Sheet** (Graham, 30 December 2026), in the TRG Prime macros compendium. It makes a PDF of a character on the Core Rulebook's own two-page sheet and downloads it. A printed page: the boxes cannot be typed in.
- **Whose:** the selected token's character, or one picked from a list. Players can export characters they own.
- **The figures are the actor sheet's own.** Where a total is broken into boxes, the last box (Mod or Misc) takes whatever has no box of its own, so the boxes always add up.
- **What does not fit goes on further pages** in the same style: feats, attacks, gear, spells and the rest.
- **Put right on the sheet's picture:** the misspelt skill names; "Diet", which is Deity; and Survival, which was missing.
- **Left blank:** Hair/Eyes, which the system does not record.

## 3.721.134 — 30 December 2026: the penalty of worn armour

Full notes in `Reports/release-notes-3.721.134.md` (R-0212).

- **A character's worn armour has its own Armour Check Penalty figure**, `system.combat.acp.armour`, after quality, Lightweight, material, runes and feats, and without the shield's. Nothing on the sheet changes. Echoes of Steel 0.22.12 uses it for the Berserker's Pain Resistance and Unhindered Motion, which went by the figure printed on the item and so were lost in Lightweight Full Leather (Graham, 30 December 2026).

## 3.721.133 — 30 December 2026: choosing a container

Full notes in `Reports/release-notes-3.721.133.md` (R-0211).

- **Putting something away now shows every container it could go in** (Graham, 30 December 2026: "it seems to default to backpack and not offer stash sack"). A Stash Sack that was full or not invested used to be left off the list, and if that left only the Backpack, the item went in there without asking. It is now listed, greyed out, with the reason: "65 of 50 lb, no room" or "not invested".
- **It goes straight in only when the character has just one container for that kind of thing.** The first with room is ticked. Quivers and sheaths are still listed only for what they take.
- **If nothing has room, the message says why** for each.
- **Something that weighs nothing goes into a container that is over its limit.** It was refused.

## 3.721.132 — 30 December 2026: sheaths, pouches and books

Full notes in `Reports/release-notes-3.721.132.md` (R-0210).

- **More things hold what they say they hold** (Graham, 30 December 2026). The Wrist Sheaths and the Concealed Sheath take one Tiny item, the Parrying Scabbard one weapon, and Ring, Poison one dose of poison. A weapon in a sheath still counts as sheathed.
- **The Wrist Sheath (Spring) gives up its weapon for 0 AP** in combat, as printed. Nothing provokes.
- **Coins and water are counted on the thing that holds them:** the coin Pouch (50 coins), the Waterskin (a day's water) and the Jar/Jug (2 quarts). Type the number in the Containers card. The coins there are a note of where they are; the character's coin total does not change. The Component Pouch shows its uses there, and casting still spends them.
- **Books say what is written in them:** a Spellbook's spells, and a Formula Book's or Crafting Book's formulae, counted on its row and named when you point at it.
- **A Backpack holds 50 lb and Saddlebags 80 lb.** The book prints neither. A GM's "Holds Up To" replaces them.
- **A player is refused the wrong kind of thing; a GM is asked.** Size comes from the item; one with no size goes by weight (1 lb is Tiny, 3 lb Small).
- **Sourcebooks can add their own containers.** Echoes of Steel 0.22.11, Dreams & Shadows 1.0.10, Eldritch Arts 0.19.9 and Pillars of Faith 0.13.12 do.

## 3.721.131 — 30 December 2026: containers hold things

Full notes in `Reports/release-notes-3.721.131.md` (R-0209).

- **Things can be put inside the Backpack, Saddlebags, Sack, both Chests, the Quiver, the Crossbow Bolt case, the ammunition Pouch and the Never-Ending Stash Sacks** (Graham, 30 December 2026). They have a card of their own on the Items tab, saying how full each one is, with what is inside listed under it. Click the box button on any item to put it in or take it out, or drag it.
- **What will not fit is refused.** As much of a stack as will go can be put in, and a GM can put the rest in anyway. A Quiver takes arrows, a Bolt case bolts, and an ammunition Pouch 20 bullets or 50 darts, or some of each.
- **The weight still counts**, except in an invested Stash Sack. Each Stash Sack now has its own limit; they used to share one total. Anything already stowed is in the character's Stash Sack.
- **Containers go inside containers**, but never a Stash Sack inside a Stash Sack.
- **A container takes what is in it along** when it is dropped on another sheet, sent to the party, given or taken. Deleting one asks whether to keep the things inside.
- **In combat** putting something in or taking it out is an Interact, 1 AP. Drawing a weapon straight from a container is that one Interact.
- **A GM can set how much a piece of gear holds**, on its own sheet: "Holds Up To". The Backpack and Saddlebags have no limit until then, and a number on any other gear makes it a container.
- No migration, no compendium changes.

## 3.721.130 — 29 December 2026: creatures already in a world lose their broken pictures

Full notes in `Reports/release-notes-3.721.130.md` (R-0208).

- **A creature already in a world loses its broken pictures** (Graham, 29 December 2026). Fiends & Fables named five files that do not exist, on 306 items, and 0.50.9 put the compendium right. When the GM opens the world, each creature placed before then takes those pictures from its compendium entry, on its attacks, race, heritage, armour and spells, and on its unlinked tokens.
- **Only those five missing files are replaced.** Every other picture, chosen or not, is left alone.
- It needs Fiends & Fables 0.50.9. A creature made by hand, with no compendium entry to look at, keeps what it has.
- No migration, no compendium changes.

## 3.721.129 — 29 December 2026: heritage portraits

Full notes in `Reports/release-notes-3.721.129.md` (R-0207).

- **The 45 core heritages have new portraits** (Graham, 29 December 2026), and so do the 100 in the sourcebooks: Echoes of Steel 0.22.10, Dreams & Shadows 1.0.9, Inner Tempest 1.1.9, Eldritch Arts 0.19.8 and Pillars of Faith 0.13.11.
- **So do the feats with the Heritage trait:** Half-Elf, Half-Orc, Half-Ogre, Beastman and Adoptive Race here, and ten in the sourcebooks. Enigma, an archetype, already had its own. Every other feat keeps its picture.
- **Characters with a core heritage show the new picture at once:** the files keep their names. Those with a sourcebook heritage or one of these feats take theirs when the GM opens the world. A picture you chose yourself is left alone.
- No migration. The Feats compendium changed (5 pictures only).

## 3.721.128 — 29 December 2026: archetype portraits

Full notes in `Reports/release-notes-3.721.128.md` (R-0206).

- **The 28 core archetypes have their own portraits** (Graham, 29 December 2026), on the feat that begins each, and so do the 107 in the sourcebooks: Echoes of Steel 0.22.9, Dreams & Shadows 1.0.8, Inner Tempest 1.1.8, Eldritch Arts 0.19.7 and Pillars of Faith 0.13.10.
- **Every other feat keeps its picture**, in its sourcebook's hue.
- **A character who already has the archetype takes its portrait** when the GM opens the world. A picture you chose yourself is left alone.
- No migration. The Feats compendium changed (28 pictures only).

## 3.721.127 — 29 December 2026: background portraits

Full notes in `Reports/release-notes-3.721.127.md` (R-0205).

- **The 42 core backgrounds have new portraits** (Graham, 29 December 2026), and so do 58 in the sourcebooks: Echoes of Steel 0.22.8, Dreams & Shadows 1.0.7, Inner Tempest 1.1.7, Eldritch Arts 0.19.6 and Pillars of Faith 0.13.9.
- **Characters with a core background show the new picture at once:** the files keep their names. Those with a sourcebook background take theirs when the GM opens the world. A picture you chose yourself is left alone.
- No migration, no compendium changes.

## 3.721.126 — 29 December 2026: class portraits

Full notes in `Reports/release-notes-3.721.126.md` (R-0204).

- **The eight core classes have new portraits** (Graham, 29 December 2026), and so do the 25 classes of the sourcebooks: Echoes of Steel 0.22.7, Dreams & Shadows 1.0.6, Inner Tempest 1.1.6, Eldritch Arts 0.19.5 and Pillars of Faith 0.13.8.
- **Class abilities keep the pictures they have**, so each sourcebook's own hue is unchanged.
- **A character already of the class takes its portrait** when the GM opens the world. A picture you chose yourself is left alone.
- No migration. The Classes compendium changed (pictures only).

## 3.721.125 — 29 December 2026: sourcebook race portraits

Full notes in `Reports/release-notes-3.721.125.md` (R-0203).

- **A character of a sourcebook race takes its new portrait** when the GM opens the world (Graham, 29 December 2026: "assign the attached icon images to the respective races"). The portraits are in Echoes of Steel 0.22.6, Dreams & Shadows 1.0.5, Inner Tempest 1.1.5, Eldritch Arts 0.19.4 and Pillars of Faith 0.13.7.
- **A picture you chose yourself is left alone.** Only the grey figure, or a picture out of the same sourcebook, gives way.
- No migration, no compendium changes.

## 3.721.124 — 29 December 2026: names on the party sheet

Full notes in `Reports/release-notes-3.721.124.md` (R-0202).

- **Names no longer run into the first skill** on the party sheet's Skills tab: the column is as wide as the longest name. A very long name is cut with "…" and shown whole on hover.
- **The lines between rows meet** on the Skills, Inventory and Encounter tabs, and an item's name sits level with the rest of its row.
- No migration, no compendium changes.

## 3.721.123 — 29 December 2026: readable party tables

Full notes in `Reports/release-notes-3.721.123.md` (R-0201).

- **The party sheet's tables are readable.** Inventory, Skills and Encounter had Foundry's dark band behind the rows and a darker one behind the headings. They now sit on the parchment.
- **The same in the Send to Party window**, which 3.721.122 meant to do and did not.
- No migration, no compendium changes.

## 3.721.122 — 29 December 2026: moving items between sheets

Full notes in `Reports/release-notes-3.721.122.md` (R-0200).

- **Goods can be picked up.** Every weapon, armour, shield, piece of gear, consumable and stack of ammunition on a character's or creature's sheet can be dragged by whoever owns that actor, and the party's rows by the GM. No row could be before: the party sheet accepted a drop, but nothing could be dragged to it.
- **Send to Party** on the Items tab lists what the actor carries, and its coin, with a tick and a number for each. A creature's are all ticked to begin with; a character's are not. A GM's send makes one chat card for the lot.
- **Right-click a row** of an actor sheet for Open and Send to Party. With Shared Library 0.10.0, publishing to the Shared Library is there too.
- **A drop on another sheet moves the item.** From another character or creature it asks Move or Copy (Copy is the GM's), and how many of a stack. From the party to a character it is a withdrawal, with its chat card. From a compendium or the Items list it adds the item, as before.
- **Natural weapons and what a feature grants stay** with their owner, as on the party sheet. The list says which.
- **The sheet keeps its place.** It used to jump to the top of the tab after any change to the actor.
- No migration, no compendium changes.

## 3.721.121 — 29 December 2026: a charged item's PP

Full notes in `Reports/release-notes-3.721.121.md` (R-0199).

- **"NaN/12 PP" on wands and staves is gone.** Editing a charged item in its own window had wiped its charge, after which it could be cast from without running out.
- **An item already wiped reads as full**, as its true charge is lost. The GM may set it: the item's window now has Power Points Held and Maximum Power Points.
- No migration, no compendium changes.

## 3.721.120 — 29 December 2026: the character sheet, reviewed

Full notes in `Reports/release-notes-3.721.120.md` (R-0198).

- **Attacks on the Combat tab:** each weapon in hand and natural attack, with its attack bonus and its damage at your BAB, and the buttons to roll them.
- **Conditions show on every tab**, under the HP and PP bars.
- **The Combat tab's cards show totals.** What makes them opens from a button.
- **The GM tab is on the same row** as the others, and a narrowed sheet goes to one column.
- **Search boxes** on Feats & Abilities and Items.
- **Rarely used buttons** on Combat and Effects are under "More".
- **Hints** that named tabs the sheet has not got name the right ones.
- Display only: no roll has changed. No migration, no compendium changes.

## 3.721.119 — 29 December 2026: the saving throw buttons

Full notes in `Reports/release-notes-3.721.119.md` (R-0197).

- **The Summary tab's saving throw buttons fit their text**, which had sat low in them.
- Display only. No migration, no compendium changes.

## 3.721.118 — 29 December 2026: the Summary tab, tidied

Full notes in `Reports/release-notes-3.721.118.md` (R-0196).

- **Attribute names are whole**, and the six Combat Readiness figures sit in two rows of three.
- **A character over the Weight Allowance is told so**, with what it costs in Dexterity and Speed. The allowance reads as text, not a box.
- **Gender, age, height, weight and loyalties** open from the button beside "Character".
- The Languages panel says where the Race is.
- Display only. No migration, no compendium changes.

## 3.721.117 — 29 December 2026: one speed on both tabs

Full notes in `Reports/release-notes-3.721.117.md` (R-0195).

- **The Summary and Combat tabs show the same speeds**: what the character moves at after armour, load, feats and effects. The Summary tab had shown the base speed.
- **Hover a speed to see what made it.** Armour, encumbrance, rounding, forms and granted speeds are in the list.
- **Base speeds are typed behind the button beside "Movement & Load"**, burrow with them (it was on the Combat tab).
- Display only. No migration, no compendium changes.

## 3.721.116 — 29 December 2026: the Summary tab's Archetype field

Full notes in `Reports/release-notes-3.721.116.md` (R-0194).

- **The Archetype field on the Summary tab names the character's archetype feats**, every sourcebook's included. With none, it is the box you can type in, as before.
- Display only. No migration, no compendium changes.

## 3.721.115 — 29 December 2026: the Magic tab, folded

Full notes in `Reports/release-notes-3.721.115.md` (R-0193).

- **Each card above the spell list is one line until you open it**, as a skill's details are. The line shows its count, and says in a highlighted note what is still to choose, prepare or memorise.
- **Spellcraft, its DC, Caster Level and "focus in hand"** stay on show. Tradition, casting attribute, base power points, control levels and the Spellcraft bonuses open from the button beside them.
- Display only. No migration, no compendium changes.

## 3.721.114 — 29 December 2026: standing rules in the Casting DC

Full notes in `Reports/release-notes-3.721.114.md` (R-0191, R-0192).

- **A sourcebook's standing rule on the Casting DC is in the DC**, so the box shows it: Ley Bond, Ley Line Connection, High Mage's Focus and Null Aura (Eldritch Arts 0.19.3), Eclectic Cadence and Specialist Curiosity (Dreams & Shadows 1.0.4). They were a bonus or penalty on the roll instead. No result changes.
- **A Specialist Spell's Spell Concentration check**, struck while casting or sustaining it, uses the reduced DC.
- No migration, no compendium changes.

## 3.721.113 — 29 December 2026: the Casting DC on the last box

Full notes in `Reports/release-notes-3.721.113.md` (R-0190).

- **The Casting Conditions box says the Casting DC** above its Cast button, after every modifier and with what makes it up. It changes as you tick Defensive Casting, a reagent or a sourcebook's option.
- No migration, no compendium changes. The rules are unchanged.

## 3.721.112 — 29 December 2026: a grip button, sourcebook icons, and the Class column

Full notes in `Reports/release-notes-3.721.112.md` (R-0186 to R-0189).

- **A held Hand & a Half weapon has a 1H/2H button on its row.** In combat the first change each round is free and another is an Interact action (1 AP, provokes); out of combat it is free.
- **The Class column on the Skills tab** showed the full Class Bonus under Jack of All Trades. The totals and rolls were right.
- **A spell only one feat grants** (`flags.trg-prime.grantOnly`) is no longer offered when a character learns, prepares or chooses spells.
- **A sourcebook's feats, spells and abilities already on a sheet take their book's new icons** when the Gamesmaster opens the world. A picture you chose yourself is left alone.
- No migration, no compendium changes.

## 3.721.111 — 28 December 2026: "+1 base" is the whole base damage

Full notes in `Reports/release-notes-3.721.111.md` (R-0185).

- **BAB and criticals add the weapon's whole base damage** (R-0185). They added one die a step, so a greatsword (2d6) at BAB +6 rolled 3d6 for 4d6, and a serious critical added 2d6 for 4d6.
- **A creature's critical adds its whole base too.** Its printed damage is unchanged.
- **A spell whose damage replaces the weapon's** (Eldritch Arts' Spirit Arrow) adds its own Base Damage on a critical, and nothing if it has none.
- Weapons of one die roll what they did. No migration, no compendium changes.

## 3.721.110 — 28 December 2026: a class spell added by hand, and casting in armour

Full notes in `Reports/release-notes-3.721.110.md` (R-0183, R-0184).

- **A spell added by hand counts as the class's own** when it is of the class's tradition and schools (R-0183). A Warmage's Battle Casting and Arcane Momentum knew only spells taken with the Repertoire card's Pick, so one added from the compendium paid the armour penalty and the full +5 for Defensive Casting.
- **Casting in armour goes by the caster's own tradition** (R-0184). A spell of two or more traditions took no penalty from anybody; an arcane caster now pays for one in armour as for any other.
- No migration, no compendium changes; spells already on a sheet count at once.

## 3.721.109 — 28 December 2026: a sourcebook's casting archetype

Full notes in `Reports/release-notes-3.721.109.md` (R-0182).

- **A sourcebook's archetype can prepare cantrips each day as the Priest does** (R-0182): the card on the Magic tab, the line at daily preparation, and Spellcraft casts on the tradition's ability. Dreams & Shadows 1.0.2 uses it for the Mentalist and the Dabbler.
- With no such module nothing changes. No migration, no compendium changes.

## 3.721.108 — 28 December 2026: a heritage's choice gets its Use button

Full notes in `Reports/release-notes-3.721.108.md` (R-0181).

- **Numari and Undgar can choose their specialist skill, and Taurin its Verdant cantrip** (R-0181). Their card said to press Use, and the sheet drew no Use button.
- Any race, heritage or background from a sourcebook that declares a choice now has the button.
- A choice whose book names the options is a pick list (`specialistChoice.from`). Echoes of Steel 0.22.3 supplies the lists for Numari and Undgar. No migration, no compendium changes; a character already made gets it too.

## 3.721.107 — 28 December 2026: a module can add a condition

Full notes in `Reports/release-notes-3.721.107.md` (R-0180).

- **A module can add a condition, and the system then lays it wherever it is named** (R-0180): a feat, an ability, a spell, an aura, a Strike rider, a peril or an affliction's stage. The Codex's designed conditions are the first.
- An Immunity can name it, or one of its traits. It is offered on the token, in Add Effect and in the modifier tool.
- With no such module nothing changes. No migration, no compendium changes.

## 3.721.106 — 28 December 2026: a player's ability that gives immunity after its save

Full notes in `Reports/release-notes-3.721.106.md` (R-0179).

- **A player's use of an ability that makes the target immune after its save now finishes** (R-0179). It rolled the save and stopped: no damage, no condition and no card, with the Power Points spent. The Gamesmaster's use always worked.
- The same for a Strike whose rider gives immunity, or whose drain grows with each hit.
- No migration, no compendium changes.

## 3.721.105 — 28 December 2026: the Effects tab

Full notes in `Reports/release-notes-3.721.105.md` (R-0177, R-0178). Appearance only.

- The "+ Affliction" button shows its whole label (R-0177). It was cut off at the card's edge.
- The notes beside "Temporary" and "Permanent" are the headings' dark red (R-0178). They were pale gold on cream.

## 3.721.104 — 28 December 2026: an affliction the Gamesmaster begins

Full notes in `Reports/release-notes-3.721.104.md` (R-0176).

- **An affliction whose incubation is not a set time can be begun** (R-0176). Lycanthropy incubates "until full moon". Its card said to begin it from the sheet and nothing there did, so it never came. The Gamesmaster now has a play button beside it in the sheet's list of afflictions. It begins at the stage the exposure save chose, and any duration runs from then.
- A creature's caught affliction reads "Incubating" while it waits. It read "Ready to Apply".
- An incubation in minutes, hours or days still ends on its own. No migration, no compendium changes.

## 3.721.103 — 27 December 2026: a Partial against an affliction, and how long an affliction lasts

Full notes in `Reports/release-notes-3.721.103.md` (R-0174, R-0175).

- **A Partial on an affliction's stage save worsens it by one stage**, as a Failure does (R-0174). It left the stage as it was. This applies to every poison, disease and curse.
- **An affliction's duration runs from its first stage, not from the exposure** (R-0175). Arsenic incubates for 10 minutes and lasts 5, so it was over before it began and never did anything.
- A creature incubating when this is installed has its duration counted from its first stage. One already at a stage keeps the end it has. No migration, no compendium changes.

## 3.721.102 — 27 December 2026: no critical injury from damage a creature is immune to

Full notes in `Reports/release-notes-3.721.102.md` (R-0173).

- **A creature immune to mundane attacks, to a weapon group or to all damage no longer takes the critical injury** of a Strike that did it no damage. Only the damage type and traits were asked.
- **A bomb asks the same**, as a mundane source: one that did 0 damage could kill with its injury.
- **A creature immune to critical injuries takes none from a spell attack**, a fall, a peril or any other route that rolls one. Only Strikes, bombs and poisons asked.
- The Gamesmaster's modifier console still inflicts the injury it is told to. No migration, no compendium changes.

## 3.721.101 — 27 December 2026: a weapon group as a defence, "mundane" as an Immunity and a Weakness, complete critical immunity, and "cannot be Flat-Footed"

Full notes in `Reports/release-notes-3.721.101.md` (R-0170, R-0171, R-0172).

- **A weapon group on a creature's Resistances, Immunities or Weaknesses line is applied** (R-0170). "sword" (or "swords", "sword weapons") halves, prevents or adds half to the damage of a Strike made with a weapon of that group. The thirteen groups are the core's own. Damage that is not a weapon's (a spell, Bleeding, the Apply Damage dialog) is not touched.
- **"mundane" on the Immunities line** now prevents damage from a non-magical source, as "non-magical" does. It was read and did nothing.
- **"mundane" or "magic" on the Weaknesses line** now adds half from that kind of source. It was read and did nothing.
- **Complete immunity to critical results** (R-0171). "critical damage" or "critical results" on a creature's Immunities line: a hit on it is never a critical, so no bonus damage dice and no critical injury, from a Strike, a spell attack, a Spiritual Weapon or a bomb. "critical" alone stays the narrower immunity (the dice land, the injury is ignored).
- **A creature that cannot be Flat-Footed is not treated as Flat-Footed** (R-0172). Immunity to the Flat-Footed condition (an Ooze by its type, or "flat-footed" on the Immunities line) stopped the condition being laid and nothing else: a hidden attacker, Surprise Attack and a feat that treats its target as Flat-Footed still took its Dexterity and dodge and counted it Flat-Footed for Sneak Attack and the like. They no longer do.
- No published creature carries a weapon group, "mundane", "magic" or the new critical words on those lines. The Oozes of Fiends & Fables, and any creature already immune to Flat-Footed, gain what R-0172 gives. No migration, no compendium changes.

## 3.721.100 — 26 December 2026: standing up provokes, and a failed Kip Up always stands

Full notes in `Reports/release-notes-3.721.100.md` (R-0169).

- **The Stand action provokes** (R-0169). A Prone character who stands in an encounter offers an Attack of Opportunity to every enemy with it in reach ("standing up in your reach"), as a manipulate action or a ranged attack does.
- **A failed Kip Up always stands.** The Stand action is forced on the character: 1 AP is spent if there is any, and the standing provokes. 3.721.98 kept the character Prone when it had no AP; that was wrong.
- **A Kip Up Fumble** spends 1 AP and does nothing, as before. A Success still stands free and provokes nothing.
- No migration, no compendium changes.

## 3.721.99 — 24 December 2026: proficiency feats you already have the benefit of

Full notes in `Reports/release-notes-3.721.99.md` (R-0168).

- **An armour or shield proficiency feat that would give nothing is not offered** (R-0168). A Fighter is no longer shown Armour Proficiency, Light, Medium or Heavy, nor the three Shield Proficiency feats; a Druid is not shown Light but still is shown Medium and Heavy. Only a whole category counts: a class with a few named medium armours is still offered the Medium feat.
- **And it counts as held for a prerequisite.** Armour Proficiency, Medium asks for Armour Proficiency, Light: a class with light armour may now take it without the Light feat it can no longer be offered.
- No migration, no compendium changes.

## 3.721.98 — 24 December 2026: four fixes from the table

Full notes in `Reports/release-notes-3.721.98.md` (R-0163 to R-0167).

- **A creature that is down is not offered an Attack of Opportunity** (R-0163). Dead, Dying, Unconscious or Petrified creatures are left out when a move provokes: they are not offered the attack, and they are no longer listed on the GM's "nobody in reach can answer" card either. A creature that falls after a card was posted cannot answer it.
- **Kip Up removes Prone** (R-0164) on a Success and on a Failure ("You stand normally"). A Fumble leaves it.
- **Kip Up's AP is charged** (R-0167). In an encounter a Failure spends the 1 AP of the ordinary Stand, and with no AP left the character stays Prone; a Fumble wastes 1 AP.
- **Unyielding Tenacity is asked at the moment it answers** (R-0165). When damage would take the character to 0 HP, its player is asked whether to use it: 1 HP, no Dying, Injured +1, the day's use and (in an encounter) the reaction spent. Not offered against a blow that kills outright, with no use left, or with no reaction. The Use button stays.
- **Cutting Words is offered when an enemy attacks** (R-0166), as Stone Shield is: before the roll, to the caster attacked, and on a Strike to a caster whose ally is attacked. Yes is the ordinary cast at the attacker; the penalty lands on the attack about to be rolled. Not offered before a skill check: cast it from the sheet for that, as before.
- No migration, no compendium changes.

## 3.721.97 — 24 December 2026: Charge, the other targeted basic actions and fourteen skill actions ask who they are used on

Full notes in `Reports/release-notes-3.721.97.md` (R-0160, R-0161, R-0162).

- **Charge chooses its target from a list.** Pressing Charge with no target used to stop with "target the creature you are charging first". It now opens the same target list a Strike, Hunt Prey and Death Mark use; pick the creature and the charge is armed on it. With exactly one creature already targeted nothing is asked, as before.
- **One creature only.** Several chosen, or your own token, is refused with a notice. Closing the list cancels the Charge; nothing is armed and no AP is spent.
- **Seven more basic actions do the same** (R-0161): Aid Defensive, Aid Offensive, Disarm Attack, Grapple Attack, Shield Bash, Shove Attack and Trip Attack. Pressed with nothing targeted they used to warn "target a token first, or roll without one" and roll with no DC; they now open the target list first. Coup de Grace, which stopped, opens it too. Closing the list cancels with nothing spent; the list's "Continue anyway" still rolls with no target for the GM to compare. With a creature already targeted nothing is asked.
- **Fourteen skill actions do the same** (R-0162), the ones used on one creature you address: Aggravate, Feint, Command, Command an Animal, Coerce, Demoralise, Make an Impression, Detect Deception, Pierce Disguise, Read Emotion, Discern Secret Message, Pick Pocket, Resuscitation and Stunned Manoeuvre. The skill actions met against everyone observing, an area, or someone seldom on the map (Hide, Sneak, Bluff, Create a Diversion, Trickery, Conceal an Object, Rally, both Barters, Assess Tracks, Ambush, Sniping) are left as they were.
- **Not asked:** an action resolved for you as a reaction (Guardian Defence's Aid Defensive, a Shove made as a reaction), and a press with the modifier key held that skips the dialogs.
- **Nothing else changes.** The move, its limits, the Strike at the end and its +4 are as they were. No migration, no compendium changes.

## 3.721.96 — 23 December 2026: the In Sunlight condition is removed once; harness debt cleared

Full notes in `Reports/release-notes-3.721.96.md` (R-0158, R-0159).

- **No more "In Sunlight remove failed" in the console.** Taking a template that carries a Sunlight ability off a creature (Fiends & Fables' Vampire) tried to remove its In Sunlight condition once for every item deleted; all but the first failed, seventeen times over. It is removed once. The creature was always left correct; only the console was wrong.
- **Nothing else changes in play.** No migration, no compendium changes.
- **Harness:** sixteen mutation files whose anchors had gone stale are re-anchored, three checks tightened, and every mutation file passes.

: a granted trait is no longer stored again at every save

Full notes in `Reports/release-notes-3.721.95.md` (R-0157).

- **The Creature Traits box holds what was typed.** It showed the line with effects already added, and the sheet saves the whole form on every change, so a feat, race or ability that grants a trait by effect (Vesperyn, Unliving, Half-Orc) had it stored once more at each save. Graham, 23 December 2026: "why Vesperyn 51 times?" What effects add is now listed under the box, read only, as it is for Resistances, Immunities and Weaknesses since 3.666.4.
- **Each trait reads once**, whatever is stored.
- **Existing characters are cleaned** the first time a Gamesmaster opens the world: a stored line with a repeated trait loses its repeats and the traits its effects still grant. A line with no repeat is left exactly as typed. The migration notice names each actor changed.
- No trait a character has is lost: the effect goes on granting it.

## 3.721.94 — 23 December 2026: Average Party Level rounds down (CR-1)

Full notes in `Reports/release-notes-3.721.94.md` (R-0156).

- **Average Party Level rounds down.** It rounded to the nearest level, a half up: levels 7, 7, 6, 6 read as APL 7. Graham, 22 December 2026: "The default as explained in the Core Rulebook is always round down unless a specific rule states otherwise." They now read as APL 6.
- **Who sees a difference:** a party whose average level has a fraction of one half or more. Its APL is one lower, so the same encounter sits one row higher on the EL − APL table. The party sheet's summary and the rewards card both read the one function.
- The exact average is still shown beside it.

## 3.721.93 — 23 December 2026: a level rule a module can supply (CP-1, CP-2)

Full notes in `Reports/release-notes-3.721.93.md` (R-0155).

- **A module can supply a character's level rule.** `registerLevelRule(key, { xpPerLevel(actor), maxLevel(), extendProgression(ctx) })` on the module API. The core asks it for the XP a level costs a character (TRG Prime Codex 3.16, Chapter 11: "XP required per level = 10,000 × XP Factor"), the campaign's highest level (Chapter 26: "Agree the permitted maximum level for the campaign"), and a class table's row past its last printed one.
- **With nothing registered the core is unchanged:** 10,000 XP a level, 20 levels, and a level past the table reads its last row. An answer that throws, an XP cost below 1,000 and a maximum below 20 are passed over.
- **Class Bonus past 20th level**, only in a campaign whose maximum is above 20, and then for every creature: "+7 at 25th level, +8 at 30th level and by +1 every five levels thereafter."
- Feat picks, ability increases, the Conviction Pool, invested items, Hit Points and Skill Points were already formulas and are untouched.

## 3.721.92 — 22 December 2026: a seam for Codex Chapter 28 Chaos Results (CP-8)

Full notes in `Reports/release-notes-3.721.92.md` (R-0154). No migration, no compendium changes. With no module registered, nothing changes.

- New on the module API: `registerChaosRules(key, { active })`. While a registered module's `active()` is true:
  - a skill check or saving throw flagged Chaos is a Success, whatever its total;
  - an attack's unmodified 1 whose Fumble Check also shows an unmodified 1 is Chaos and not a fumble; announced on the new hook `trgPrimeAttackChaos`.
- `trgPrimeStrikeResolved` carries `unmodified`; `trgPrimeCheckResolved` carries `chaos`.

## 3.721.91 — 19 December 2026: Hunt Prey chooses its prey from a list

Full notes in `Reports/release-notes-3.721.91.md` (R-0153). No migration, no compendium changes.

- Hunt Prey no longer needs a target set first: with no single target, the creature is chosen from the target list, as Death Mark does (Graham, 19 December 2026).

## 3.721.90 — 19 December 2026: the aura toggle reads a trait printed in the text

Full notes in `Reports/release-notes-3.721.90.md` (R-0152). No migration, no compendium changes.

- An ability whose Traits field is blank but whose text prints "(aura, …)" after its name now gets the aura toggle: the Marilith's Aura of Command and the Khavar's Aura of Paranoia (found by Graham, 19 December 2026).

## 3.721.89 — 19 December 2026: an aura toggle on Aura-trait feats and abilities

Full notes in `Reports/release-notes-3.721.89.md` (R-0151). No migration, no compendium changes.

- Every feat or ability with the Aura trait that gives off an aura has an on/off button on the character sheet. Turning it off or on is a free action (Graham, 19 December 2026).

## 3.721.88 — 19 December 2026: the chat keeps hidden creatures hidden

Full notes in `Reports/release-notes-3.721.88.md` (R-0150). No migration, no compendium changes.

- A hidden creature's own chat messages go to the GM only. Players see a message that mentions a hidden creature with "an unseen creature" in place of its name and no picture of it (Graham, 19 December 2026).

## 3.721.87 — 19 December 2026: reports moved to Reports/

Full notes in `Reports/release-notes-3.721.87.md` (R-0149). No game changes, no migration.

- Release notes, live-testing reports and the other reports now live in the `Reports` folder inside the system, not its root (Graham, 19 December 2026). New ones go there too.

## 3.721.86 — 19 December 2026: awareness-based target selection

Full notes in `release-notes-3.721.86.md` (R-0148). No migration, no compendium changes.

- Target lists for attacks, spells and abilities offer only creatures the acting character is aware of, or that are on the combat tracker (Graham's brief, 19 December 2026). Targeting by hand (T) is unchanged.
- An Undetected or Unnoticed creature is unknown to everyone except allies on its side and those the GM marks with the new **Detected by…** button on its token HUD. Hidden, Concealed and Invisible creatures are still known.
- Areas still catch everyone in them.
- A hostile NPC's token placed on a scene starts hidden from players and Undetected (world setting "Hostile NPCs start hidden", on by default).

## 3.721.85 — 19 December 2026: every player character's token linked

Full notes in `release-notes-3.721.85.md` (R-0147). **World migration** (schema 3.721.85); no compendium changes.

- A player character's token is always linked to the character, including a duplicated or imported character, so a spell, damage or condition on the token shows on the sheet (Graham, 19 December 2026).
- The migration links every existing character's token and lists any unlinked character tokens already on a scene, to be replaced.

## 3.721.84 — 19 December 2026: hover a sheet item's name for its description

Full notes in `release-notes-3.721.84.md` (R-0146). No migration, no compendium changes.

- Hovering over the name of a feat, spell, ability, piece of equipment or any other item on the character sheet shows its description, as the selection lists do since 3.721.83 (Graham, 19 December 2026).

## 3.721.83 — 19 December 2026: hover a picker row for its description

Full notes in `release-notes-3.721.83.md` (R-0145). No migration, no compendium changes.

- Hovering over a row in any selection list (feats, spells, abilities, equipment, the spellbook and spell preparation lists) shows that entry's description beside the list (Graham, 19 December 2026), so there is no need to open each one.

## 3.721.82 — 19 December 2026: the fumble card's buttons do something

Full notes in `release-notes-3.721.82.md` (R-0144). No migration, no compendium changes.

- The save button on a fumble 100 did nothing (Graham, 19 December 2026). It now rolls the weapon's damage and makes the basic save against it: the degree decides the share, and a bad result rolls a critical injury. The "spend 2 Interact actions to free yourself" button did nothing either; it now spends the AP and removes the condition.

## 3.721.81 — 19 December 2026: In Sunlight is on the sheet, switched off

Full notes in `release-notes-3.721.81.md` (R-0143). No migration, no compendium changes.

- A creature with Sunlight Weakness or Vulnerability now carries In Sunlight switched off, given the moment it gains the ability (Unliving Vampire, for one) and, for creatures already in the world, when the GM loads it. Switching it on applies injured 2 and slowed 2; switching it off removes them (before, switching it off on the sheet left them).

## 3.721.80 — 19 December 2026: Press the Advantage does what it says

Full notes in `release-notes-3.721.80.md` (R-0142). No migration, no compendium changes.

- Press the Advantage only posted a card (Graham, 19 December 2026: it "doesn't do anything"). Now the Fighter's player chooses: a free Step 5 ft (or, from 13th, a Stride of up to half Speed), armed for their next drag at no AP, or a free Interact.

## 3.721.79 — 19 December 2026: Sunlight Weakness is the In Sunlight condition

Full notes in `release-notes-3.721.79.md` (R-0141). No migration, no compendium changes.

- A new **In Sunlight** condition replaces the per-round Sunlight cards and the scene and token Sunlit settings (Graham, 19 December 2026). Ticking it on a creature with Sunlight Weakness or Vulnerability applies injured 2 and slowed 2; unticking it puts back what was there. Sunlight Vulnerability still deals its damage at the start of each turn while it is ticked, with one short card.

## 3.721.78 — 19 December 2026: a weapon's rune bonus no longer climbs

Full notes in `release-notes-3.721.78.md` (R-0140). No migration, no compendium changes.

- Saving a runed weapon's item sheet wrote the rune's bonus into the weapon's own Attack Bonus, so a Potency I weapon gained +1 each save (Graham saw +6 in a session). The box now shows and saves only what was entered, with the rune's bonus shown beside it. The same fix for a companion's grown natural-attack damage and a natural attack's "equipped". A weapon already affected needs its Attack Bonus set back by hand.

## 3.721.77 — 18 December 2026: a Spell Adder pays where the pool cannot

Full notes in `release-notes-3.721.77.md` (R-0139). No migration, no compendium changes.

- A caster whose PP cannot pay for a spell is offered a Spell Adder use rather than refused, and refused only if they decline it (Graham, 18 December 2026).

## 3.721.76 — 18 December 2026: a wondrous item that is carried, not worn

Full notes in `release-notes-3.721.76.md` (R-0138). No migration, no compendium changes.

- The wondrous item builder has a "Carried, not worn" tick box: the item works once invested, without being worn or held (Graham's book with a +1 Spell Adder, 18 December 2026). Edit an existing built item to tick it. Every other item still has to be invested and worn.

## 3.721.75 — 18 December 2026: "Applied by hand" lists only what is

Full notes in `release-notes-3.721.75.md` (R-0137). No migration, no compendium changes.

- The Magic Items tab's "Applied by hand" card no longer lists a wondrous item's Spell Adder or a Never-Ending Stash Sack's capacity: the system applies both. They show on the item's own line instead (Graham, 18 December 2026).

## 3.721.74 — 18 December 2026: the PC helper

Full notes in `release-notes-3.721.74.md` (R-0136). No migration, no compendium changes.

- A character's sheet has a helper icon beside the Level DC. It shows how many things are still to spend after a level increase or at character generation (glowing, with a count, while any are), and clicking it lists them, each with a button to the tab that spends it (Graham, 18 December 2026).
- Starting wealth can be cleared when it is not needed: a "Not needed" button beside "Take starting wealth", and an × on the helper's row. It asks first and adds no coin.

## 3.721.73 — 17 December 2026: the Level DC on the sheet

Full notes in `release-notes-3.721.73.md` (R-0135). No migration, no compendium changes.

- Every sheet shows its Level DC (level + 14) in a small seal beside the Level, the same number checks against its Level DC use (Graham, 17 December 2026).

## 3.721.72 — 17 December 2026: the GM sets a lock's DC; a herb sets its own

Full notes in `release-notes-3.721.72.md` (R-0134). No migration, no compendium changes.

- Pick Lock and Disable Device no longer pre-fill a level-based DC. The DC is the lock's or the device's, set by the GM (Graham, 17 December 2026). The check dialog opens on "Set by the GM", and the card's Set DC applies the result once the GM enters it. A targeted peril still gives Disable Device its printed Disable DC.
- Gather Herbs' DC is the herb's own level DC, not the gatherer's (Graham, 17 December 2026). The dialog lists the compendiums' herbs with their DCs (Angelstep, level 2, DC 16; Moly, level 11, DC 25), and the card names the herb gathered. An Uncommon herb is +2 to find, a Rare one +5 (Graham: "it should be harder to find"; Firqueline, level 7, DC 23). A herb not listed is the GM's to set. Cover Tracks is unchanged.

## 3.721.71 — 17 December 2026: derived fields are not saved back

Full notes in `release-notes-3.721.71.md` (R-0133). No migration, no compendium changes.

- Maximum HP, a character's Conviction maximum, the Weight Allowance and Reach are shown on the sheet but no longer saved back by it. They are worked out every time, so the saved copies only went stale (Graham, 17 December 2026). An NPC's Conviction maximum is still the GM's to type.

## 3.721.70 — 17 December 2026: the GM adjusts a character's feats

Full notes in `release-notes-3.721.70.md` (R-0132). No migration (new fields default to 0), no compendium changes.

- A Feat Allowance box on the GM tab of each character sheet: Racial, Class and General, each a whole number to add (+) or deduct (−) feats from what the character may take (Graham, 17 December 2026). The Feats tab's banner counts it and says when the GM has adjusted it.

## 3.721.69 — 17 December 2026: a touch warp asks who you touch

Full notes in `release-notes-3.721.69.md` (R-0131). No migration, no compendium changes.

- Warping a spell you cast on yourself to touch range (Invisibility's +1 PP warp, and others like it, or the Distant Spell metamagic) now opens the target picker so you can choose the creature (Graham, 17 December 2026).

## 3.721.68 — 17 December 2026: Healing Channel's d10s on a warped Cure

Full notes in `release-notes-3.721.68.md` (R-0130). No migration, no compendium changes.

- With Healing Channel, a warped Cure now adds d10s, not d8s (Graham, 17 December 2026). A Cure warped once heals 2d10, not 1d10 + 1d8; the 30-foot version's extra grows by 10 per warp.

## 3.721.67 — 17 December 2026: a Sustain that only adds asks no concentration

Full notes in `release-notes-3.721.67.md` (R-0129). No migration, no compendium changes.

- Protective Ward no longer asks for a Spell Concentration check when its caster is hurt. Its duration is a fixed 1 minute; sustaining it only widens the ward (Graham, 17 December 2026). Blink and Luminance are built the same way and follow the same rule.
- Extend Spell and Temporal Extension can now lengthen these three spells' duration.

## 3.721.66 — 17 December 2026: Coup de Grace's DC from the creature killed

Full notes in `release-notes-3.721.66.md` (R-0128). No migration, no compendium changes.

- Coup de Grace's save-or-die Fortitude DC is set by the level of the creature being killed, not the attacker's (Graham, 17 December 2026).
- Healing Trance, Rally and an Inferior item's crafting DC now read "Easy (DC -2)". The rolls were already −2; only the printed "+2" was left in their text.

## 3.721.65 — 17 December 2026: each class sees its own ability

Full notes in `release-notes-3.721.65.md` (R-0127). No migration, no compendium changes.

- When two modules give different classes an ability of the same name, the sheet now shows each character its own: its own hint, and a Use button only if its version has something to press. A module may mark its version `passive: true`. For Dreams & Shadows' Explorer and Echoes of Steel's Carnivaleur, who both have Mobile Strike.

## 3.721.64 — 16 December 2026: items used 1/hour or 1/minute

Full notes in `release-notes-3.721.64.md` (R-0125). No migration, no compendium changes.

- Rune and wondrous item activations may be 1/hour or 1/minute, kept on the game-world clock. For Dreams & Shadows' Chapter 9.
- An unknown frequency is refused instead of being treated as unlimited.
- A module check reaction may ask to be told of a Partial (`partial: true`).
- Death Mark opens the scene's target picker when no creature is targeted, instead of asking for a typed name.

## 3.721.63 — 16 December 2026: a poison stage's conditions with their own durations, and rolled Bleeding

Full notes in `release-notes-3.721.63.md` (R-0124). No migration, no compendium changes.

- A poison stage's condition may carry its own duration, and a condition's value may be a die (rolled when the stage takes hold). For Dreams & Shadows' Chapter 6 poisons.
- A condition with its own printed duration ends on time; page 232's affliction lock no longer holds it (printed duration wins).
- An effect a rule refuses to end is no longer announced as having expired.

## 3.721.62 — 16 December 2026: Character Sheet Colours

Full notes in `release-notes-3.721.62.md` (R-0123). No migration, no compendium changes.

- A world setting, *Character Sheet Colours*, lets each character's owner tint its sheet from a colour wheel (the palette button in the sheet's header). Everyone sees the same colour.

## 3.721.61 — 16 December 2026: the Death or Fatal save decides, not the row's words

Full notes in `release-notes-3.721.61.md` (R-0122). No migration, no compendium changes.

- Six critical rows' "Target dies instantly" no longer applies a Dead condition of its own. A creature that makes its Death or Fatal save, or whose dream form takes the death as Dream Defeat, is no longer marked Dead.

## 3.721.60 — 16 December 2026: a sourcebook's class feat opened to another sourcebook's class

Full notes in `release-notes-3.721.60.md` (R-0121). No migration, no compendium changes.

- A class feat that belongs to one sourcebook's class, and is named in another class's existing-feat list, is now offered to that class too. For example, Pillars of Faith opens Echoes of Steel's Primal Endurance to the Folkwarden and the Shaman.

## 3.721.59 — 15 December 2026: seams for Dreams & Shadows Block 8

Full notes in `release-notes-3.721.59.md` (R-0120). No migration, no compendium changes.

- Coating a weapon with an injury poison can cost less AP (Poisoner's Hand).
- A module's action can carry Pick Pocket's automatic failure against a creature in combat or on guard (Plant Object), and an ability can turn that failure into a raised DC (Under Their Nose).

## 3.721.58 — 15 December 2026: seams for Dreams & Shadows Block 7c

Full notes in `release-notes-3.721.58.md` (R-0119). No migration, no compendium changes.

- A creature may be denied reactions to one mover's movement, or lose the first such reaction; a move may trigger no reactions.
- A lent feat (Borrowed Knack) works but qualifies for nothing.
- Extra hours of rest for the whole party (Call of the Road).
- A poison dose held and delivered later (Venom in the Shadow); the Strike's announcement names its declared precision dice and range band.

## 3.721.57 — 15 December 2026: seams for Dreams & Shadows Block 7b

Full notes in `release-notes-3.721.57.md` (R-0118). No migration, no compendium changes.

- **Sense Weakness's Flat-Footed is against your attacks only, as printed** (Graham's ruling of 15 December 2026, replacing that of 24 September).
- Strike riders: a module feat's Advantage, precision dice, base damage, DR ignored, Keen, Deadly (Deadly 2 on a Deadly Strike) and an upward critical raise.
- Afflictions record who delivered them; a module may change their saves, starting stage and stage damage.
- Sense Weakness and Swift Pursuit declarations for modules.

## 3.721.56 — 15 December 2026: the Wondrous Item Builder, rebuilt

Also: Confused, Controlled, Dazed, Fixated, Fleeing and Frightened carry the mental trait, readable by modules (`helpers.conditionHasTrait`). Full notes in `release-notes-3.721.56.md` (R-0117). No migration, no compendium changes.

- You say what each ability is — which saves, which type, which action, who may use it, how often — and the price and the item both follow from it. Narrow bonuses apply only to what they cover; restrictions and uses per day are enforced; Resistance (n) is n working types; an ability off the table is refused.
- A new screen, and an Edit build button on built items.

## 3.721.55 — 15 December 2026: Caster Level on the sheet; Specialist Skill names

Full notes in `release-notes-3.721.55.md` (R-0116). No migration, no compendium changes.

- A Knight feat's caster level is shown on the Magic tab (it read 0 while the system used half the character's level).
- Custom Specialist Skills can be named in the Add dialog and renamed on the sheet (the name was inside the roll button).

## 3.721.54 — 15 December 2026: seams for Dreams & Shadows' archetypes

Full notes in `release-notes-3.721.54.md` (R-0115). No migration, no compendium changes. For Dreams & Shadows 0.8.0.

- A core feat a module revises under the same name is hidden from the feat pickers (Language Master).
- A "would fall unconscious" offer may hold a creature up at 0 HP (Entity Control).
- A module's weapon rule may add flat precision damage (Knife Fighter).
- A module may mark its tokens as not creatures: they move freely and never block, threaten or flank (the Detached Shadow).

## 3.721.53 — 14 December 2026: seams for Dreams & Shadows' racial feats

Full notes in `release-notes-3.721.53.md` (R-0114). No migration, no pack changes. For Dreams & Shadows 0.7.0.

- Falls at a declared fraction (Softwing Landing); an offer on the Dying Check (Nine Lives); declared Study Target capacity and times (Memory Palace); Shadow Stance giving Hidden (Sovereign of the Veil); animal flanking partners (Pack Hunter); a granted spell's cost and components (Hunter's Gaze); `helpers.naturalHealingHP` (Cat Nap); a check reaction's degree answer (Crackcrawler, Roost Consensus); a bonus on a reaction's reroll (Fortress of Self).

## 3.721.52 — 14 December 2026: the Arcanist's note names the Spellbook

Full notes in `release-notes-3.721.52.md` (R-0113). The feats pack changes; owned copies are repaired by migration.

- The Arcanist feat's note now points to the Spellbook item and the Magic tab's Arcanist — Memorisation card.

## 3.721.51 — 14 December 2026: the Arcanist keeps the Spellbook

Full notes in `release-notes-3.721.51.md` (R-0112). One migration.

- The Arcanist feat grants the core Spellbook item, like the Wizard; the Arcanist's cantrips and levelled spells are written in from there.
- The Magic tab keeps one Arcanist Memorisation card: today's cantrips and the feat spell slots, with Open Spellbook.
- Existing Arcanists are given a Spellbook, or adopt the one they hold.
- A book class with Arcanist keeps one Spellbook with two sections.

## 3.721.50 — 13 December 2026: the Mindweaver's seams

Full notes in `release-notes-3.721.50.md` (R-0111). No migration.

- **For Dreams & Shadows Block 5:**
  - A feature may replace its class's table columns (the Undying Mindweaver).
  - A tickbox may cost PP, paid when ticked (Undying's Charisma for Strength or Dexterity).
  - A feature may grant proficiency (Undying's martial weapons).
  - A weapon may name its damage ability (Metamorphosis' Charisma).
  - The Resonance suppressor is told the trigger and the cast (Wild Psion).
  - A spell may let the caster choose a physical ability score (Body), and size a bonus by an ability score (Precognition's Charisma × 5).
  - A module may add PP to a cast's price as well as take it off (Psychic Surge 18).
  - Two modules' abilities of the same name keep their own Use buttons, picked by class (the Warmage's and the Nightblade's Specialist Spells).

## 3.721.49 — 13 December 2026: the Nightblade's and the Dilettante's seams

Full notes in `release-notes-3.721.49.md` (R-0110). No migration.

- **For Dreams & Shadows Block 4:**
  - Eclectic Magic's repertoire limits (no High Magic, four a tradition, different traditions at 1st level and for cantrips) and "your tradition" for a class with none.
  - Jack of All Trades: `classSkills: "All"`, a declared reduction of the class-skill bonus, and `untrainedActions: "*"`.
  - Declared precision dice that stack with Sneak Attack (Shadow Attack).
- Nothing changes without a class or item that declares one.

## 3.721.48 — 12 December 2026: the Explorer's and the Vexblade's seams

Full notes in `release-notes-3.721.48.md` (R-0109). No migration.

- **For Dreams & Shadows Block 3:** bonus AP for the surprise round that buys no Attack (`surpriseRoundBonusAP`), a release path for every charged item (`registerItemReleasePath`), Flat-Footed after a Stride (`flatFootedAfterStride`), a flat precision damage rider against a Flat-Footed creature, and `targetFlatFooted` on the Strike hook. Nothing changes without a module that declares one.
- **A Strike refuses points that cannot buy it** (found in the live test, 13 December 2026): when every point left is one that may not pay for a Strike (Danger Sense's, a move-only Quickened point), the Strike asks the standard "Not Enough AP" question before anything is spent. A Strike with an empty pool behaves as before.

## 3.721.47 — 12 December 2026: module check modifiers

Full notes in `release-notes-3.721.47.md` (R-0108). No migration.

- **`registerCheckModifier`:** a module can add a modifier to a check, for example the Quiet Room's −2 to Concentrate and Mental actions in its area. Casting checks now carry their spell's traits for it.

## 3.721.46 — 12 December 2026: the Dreamscape seams

Full notes in `release-notes-3.721.46.md` (R-0107). No migration.

- **`registerDamageRoute`:** a module answers for damage, healing and a Death critical meant for one of its tokens, before temporary HP. The token hit crosses the GM relay. For Dreams & Shadows' dream forms.
- **`registerItemUseRefusal`:** a module can refuse a consumable, an item activation or a goods use.
- **`shownWhen`** on a registered action keeps it off the sheet where it cannot be taken.
- **No rest benefit:** an effect flagged `restDenied` makes the next rest recover nothing, and says why.

## 3.721.45 — 12 December 2026: Choose actions, visible; firearm actions hidden by default

Full notes in `release-notes-3.721.45.md` (R-0106). No migration.

- **Choose actions** sits in a button group, readable and inside the heading.
- **Hidden by default:** a module can register a basic action with `hiddenByDefault: true`; it stays off a character's Actions tab until that character shows it. Echoes of Steel's firearm actions use it.

## 3.721.44 — 12 December 2026: the sheet's to-do

Full notes in `release-notes-3.721.44.md` (R-0105). No migration.

- **Attack & Defence table:** a "from effects" line names what Full Defence, stances and other effects add to each column; roll-only bonuses such as Offensive Stance are named under the table.
- **Choose actions:** hide Basic Actions a character does not need; saved per character.
- **Leaving a stance:** stances are Temporary effects now, and the Actions tab's Current Stance has a Leave button for each.
- **Basic Actions audit:** all 32 run live. Double Slice no longer spends its AP before refusing a character with one weapon.
- **Graham's rulings on the audit:** Shield Bash applies its damage; Coup de Grace needs a helpless target and is the weapon's Strike at an unmodified 20; a Critical Trip deals a Tiny Unarmed attack (1d2 subdual); Aim, Crawl, Grapple, Trip, Disarm and Escape check their Requirements lines.

## 3.721.43 — 11 December 2026: Empower Spell and Intensified Spell as ruled

Full notes in `release-notes-3.721.43.md` (R-0104). No migration.

- **Empower Spell:** one base die per +1 PP, bought repeatedly. It is not offered on a spell with a damage warp.
- **Intensified Spell:** one base die per +4 PP, bought repeatedly. It no longer adds to the damage roll. Criticals multiply the grown base (Fireball intensified once: 2d6, 4d6, 6d6), and Empower adds it.

## 3.721.42 — 11 December 2026: a halved fall, and a bonus received from Aid (for Dreams & Shadows)

Full notes in `release-notes-3.721.42.md` (R-0101, R-0102). No migration.

- **A fall can be halved** (`fallHalving` declaration), before the flat reductions come off (Graham's ruling). Corveth Winged Descent, Felinaris Cat's Landing.
- **The recipient of Aid can declare a boost** (`aidReceivedBoost`): a successful Aid's circumstance bonus is raised for that recipient. The Fruga heritage's +1. The Aid card names each recipient's own bonus.
- **A dropped race, heritage, class or feat applies its grants again** (R-0103): Foundry V14's drop looked like an import to the grant hook.

## 3.721.41 — 11 December 2026: re-release of 3.721.40

3.721.40 under a new version number, because its release failed on GitHub (HTTP 500) and left an empty draft. No other change. Full notes in `release-notes-3.721.41.md`.

## 3.721.40 — 10 December 2026: the Skills tab in two columns, details on demand

Full notes in `release-notes-3.721.40.md` (R-0100). Contains 3.721.39.

- **Skills show in two columns, with only Skill, Ranks, Class and Total.** A button next to each name opens its Attribute, Racial, Item, Status, Other and DC under the row. Specialist Skills are unchanged.

## 3.721.39 — 10 December 2026: a levelled alchemical item says its level; Use buttons for elixirs, herbs, oils and poisons

Full notes in `release-notes-3.721.39.md` (R-0097, R-0098, R-0099). Contains 3.721.38. Asks the GM to Migrate World once.

- **A levelled alchemical item is named for its level**: Health (3), Health (5). The base level keeps the plain name. Items already levelled are renamed on Migrate World if they still carry the compendium's name.
- **Refresh from Compendium keeps a levelled item's level and price.**
- **Elixirs, herbs, oils and poisons have a Use button** (Drink, Use, Apply). They never had one; bombs keep their Throw button.

## 3.721.38 — 10 December 2026: consumables stack; alchemical items are added at a level

Full notes in `release-notes-3.721.38.md` (R-0095, R-0096). Contains 3.721.37.

- **Consumables and ammunition stack**: an identical one added to a character or the party joins the existing row's quantity. Existing duplicate rows are left alone.
- **An alchemical item with a Higher Level ladder asks its level when added** (picker or drag, character or party), and Buy charges that level's price. Only the levels that improve the item are offered (Health 1, 3, 5 … 19).

## 3.721.37 — 10 December 2026: Daily Preparation refuses an Active stretch, with a GM override

Full notes in `release-notes-3.721.37.md` (R-0094). Contains 3.721.36.

- **Daily Preparation is refused after an Active stretch**, however long.
- **The GM may override** a refused preparation. The card says so, and the sheet's rest dialog has a GM-only "Daily Preparation only (GM)" button.

## 3.721.36 — 10 December 2026: one Rest & Daily Preparation button

Full notes in `release-notes-3.721.36.md` (R-0093). Contains 3.721.35.

- **The sheet's sun button is Rest & Daily Preparation.** It asks how long the character rested and doing what, offers Healing Trance and Power Recovery to a character trained in Meditation, runs the party Rest macro's rest for that one character, and offers Daily Preparation after a full rest. A full rest already on record offers "Daily Preparation only".
- **The Natural Healing and PP Recovery buttons are removed**, with their dialogs.

## 3.721.35 — 10 December 2026: a caster-level step that replaces a spell's duration

Full notes in `release-notes-3.721.35.md` (R-0092). Contains 3.721.34.

- **Guidance at caster level 4+ lasts 1 minute**, and **Tame at caster level 5+ lasts 10 minutes**. Both caster-level steps were prose and never applied. Owned copies are repaired, old value matched.

## 3.721.34 — 10 December 2026: Healing Channel asked at the Medicine check; Full Defence's Move at 0 AP

Full notes in `release-notes-3.721.34.md` (R-0090, R-0091). Contains 3.721.33. From Graham's table, 9 December 2026.

- **Treat Wounds and Treat Injury ask Healing Channel's PP spend** (half the caster level rounded up, at most 5, no more than the pool), add +1 class per PP to the roll, and spend the PP when the action is committed.
- **The feat's Use button's bonus arrives ticked**, offered only on those two checks; it was unticked and offered on every roll.
- **Full Defence's single Movement action costs 0 AP** ("as part of Full Defence"): a drag up to your Speed, Step, Crawl, Reposition, Stand, Tumble and the other Movement actions. It was charged its printed AP, which Full Defence's 3 AP left no room for.

## 3.721.33 — 9 December 2026: a push answered; what a held change does

Full notes in `release-notes-3.721.33.md` (R-0089). Contains 3.721.32. Approved by Graham, 9 December 2026, as seams C1 and C2 of the Echoes of Steel Block 13 audit.

- **A push a check made may be negated by the creature pushed** (`registerForcedMoveReaction`): asked before a Shove moves its target. Nothing else changes when no module registers one.
- **The action attempt says what a held change does** (`heldChange` on `trgPrimeActionAttempt`), so a module can price the Interact that puts a weapon away.

## 3.721.32 — 8 December 2026: a specific item's printed spells

Full notes in `release-notes-3.721.32.md` (R-0088). Contains 3.721.31. Approved by Graham, 9 December 2026.

- **A specific item is read for every Spell Effect its rune line prints, and a specific shield is read at all.** An item was read for the first only, and a shield for none. Items that are not specific items read as they did.

## 3.721.31 — 8 December 2026: a weapon rule's base dice, read at the hit

Full notes in `release-notes-3.721.31.md` (R-0087). Contains 3.721.30.

- **A module's weapon rule is asked for its extra base dice again when the Strike hits.** They were read only as the Strike began, so a rule that settles them at the attack roll's own question was never heard.

## 3.721.30 — 8 December 2026: a rune's own DR; a thrown shield

Full notes in `release-notes-3.721.30.md` (R-0085, R-0086). Contains 3.721.29.

- **A registered rune may raise its own item's DR** (`itemDR`): an armour's, wherever its DR is read, and a shield's for Shield Block.
- **A registered rune may let a shield be thrown** (`thrownBash`): Shield Bash asks melee or thrown, and a thrown bash is met at range.

## 3.721.29 — 8 December 2026: a module's forced save is rolled by the creature's owner

Full notes in `release-notes-3.721.29.md` (R-0083, R-0084). Contains 3.721.28.

- **A save a sourcebook's automation forces on another creature** is rolled where that creature is owned: the GM's dice, and its reactions and conviction asked of the GM. Before, a player's Use rolled it on the player's client.
- **A reaction's card** calls a save it cannot name a "saving throw" (it read "Saving save").

## 3.721.28 — 7 December 2026: openings for firearms

Full notes in `release-notes-3.721.28.md` (R-0082). Contains 3.721.27.

- **A magazine with a Load of its own** refills for its Load and fires from the magazine; half a reload where a weapon declares it.
- **Three registers:** `registerWeaponRefusal` (a weapon that may not be fired or reloaded), `registerReloadStep` (what a reload put in), `registerFumbleTable` (a weapon's own fumble table).
- **A weapon loaded beforehand** fires from the stack it names; rounds a stack says are not found again are not offered back; a Strike may be made with a round already spent.
- **A weapon enhancement may answer** a Fumble DC change, disadvantage when fired engaged, and a multiplier to Armour Rending against non-rigid worn armour.
- **8 December 2026, after the live test:** a shot already paid for reads "— the same shot." on its card (it read "— null left") and provokes nothing a second time. Run in Foundry as GM that day.

## 3.721.27 — 7 December 2026: a weapon in two groups; a material's weight on a weapon

Full notes in `release-notes-3.721.27.md` (R-0080, R-0081). Contains 3.721.26.

- **A weapon's group may name several**, separated by "/" ("Polearm/Spear"), and the weapon is in each: for proficiency, Weapon Focus, Mastery, Specialisation, Improved Critical, Weapon Exemplar and every feat or conditional keyed to a group.
- **A material's weight change reaches weapons**: a Mithril or Silver weapon weighs half, as its armour always has.

## 3.721.26 — 7 December 2026: gear a table prints

Full notes in `release-notes-3.721.26.md` (R-0079). Contains 3.721.25.

- **Declared, for content to use:** an armour's DR against one damage type (`flags.trg-prime.drByType`), a shield's own Versatile bash (`flags.trg-prime.bashVersatile`), and three material properties: `armourDrByType`, `shieldHpMultiplier`, `weaponArmourRending`.
- With the core alone nothing at the table changes: no core item or material declares any of them.

## 3.721.25 — 6 December 2026: a cast refused for the targets chosen

Full notes in `release-notes-3.721.25.md` (R-0078). Contains 3.721.24.

- **Declared, for a module to use:** `registerCastTargetRefusal`, a refusal asked once a cast's targets are final, after its own target picker and before anything is spent.
- With the core alone nothing at the table changes.

## 3.721.24 — 6 December 2026: three openings for Echoes of Steel's Grimoire spells

Full notes in `release-notes-3.721.24.md` (R-0077). Contains 3.721.23.

- **Declared, for a module to use:** a warp that makes difficult terrain formidable (G2); an ally who protects the attacked creature before the roll without stepping in (G3); a condition relief once a minute (G4).
- **Each ally's defence offer is held to its own reach**, and is told whether the attack is ranged.
- With the core alone nothing at the table changes.

## 3.721.23 — 6 December 2026: Flourish is once a turn, whoever's turn it is

Full notes in `release-notes-3.721.23.md` (R-0076). Contains 3.721.22.

- **Flourish** is cleared for every creature in the encounter as each turn starts (Graham, 6 December 2026). It was cleared only at the creature's own turn, so a Flourish on your turn refused a Flourish reaction on anyone else's.

## 3.721.22 — 6 December 2026: four openings for Echoes of Steel's archetype feats

Full notes in `release-notes-3.721.22.md` (R-0075). Contains 3.721.21.

- **Declared, for a module to use:** a thrown weapon that returns (T1); thrown Strikes that provoke nothing (T2); a critical read higher and its damage voided once it is known (T6); `when.reaction` on a conditional (T7).
- T3, T4 and T5 were approved and needed no change.
- With the core alone nothing at the table changes.

## 3.721.21 — 5 December 2026: a late DC asks a module; a sustain damage does not interrupt

Full notes in `release-notes-3.721.21.md` (R-0074). Contains 3.721.20.

- **Declared, for a module to use:** a check reaction registered `lateDC: true` is also asked when the GM sets the DC after the roll; an innate cast marked `uninterrupted` is not asked for Spell Concentration when its sustainer is hurt.
- With the core alone nothing at the table changes.

## 3.721.20 — 5 December 2026: five openings for Echoes of Steel's archetypes

Full notes in `release-notes-3.721.20.md` (R-0073). Contains 3.721.19.

- **Declared, for a module to use:** AP in a surprise round for a surprised creature; firing-into-melee cover waived for thrown attacks; improvised weapons counted in a weapon group, without their -4; an attack of opportunity on a foe entering your reach, and a Shove or Trip as the answer to a provoking Stride; rage's fatigue multiplied. Two helpers begin a rage for a module.
- With the core alone nothing at the table changes.

## 3.721.19 — 5 December 2026: stasis asked, and never charged

Full notes in `release-notes-3.721.19.md` (R-0072). Contains 3.721.18.

- **Stasis now asks the GM** like every other rule (the GM's drag was not recognised there), and **a refused move of a creature in stasis no longer costs AP** (it was charged before stasis refused it).

## 3.721.18 — 5 December 2026: the GM moves freely, asked

Full notes in `release-notes-3.721.18.md` (R-0071). Contains 3.721.17.

- **A GM's drag that a rule would refuse now asks "Move anyway?"** (Graham: "The GM should always be able to freely move an icon", asked each time). "Move anyway" places the token: no AP charged, no reaction offered. Stasis asks the same way.
- Players, and the system's own moves, are refused exactly as before.

## 3.721.17 — 5 December 2026: a declared mounted pool above the AP maximum

Full notes in `release-notes-3.721.17.md`. A repair found in the live test of 3.721.16 (R-0070). Contains 3.721.16.

- **Ride Like the Wind's pool of 4 now stands** for a rider and a mount of 3 AP each: the turn start records `mountedApAllowance` on both, and the AP clamp allows it for that round. It was clamped back to 3.
- **Nothing changes without a declared pool.** No migration.

## 3.721.16 — 4 December 2026: eleven openings for Echoes of Steel's archetype feats

Full notes in `release-notes-3.721.16.md`. Asked for by Graham (R-0069). Contains 3.721.15.

- **A declared mounted AP pool** (`mountedActionPoints`), **a lighter armour amendment** (`armourAmendment`), **a rise of the shield's DB and DR** (`shieldBonus`), **forbidden actions** (`forbiddenActions`), **CR against melee or ranged** (`criticalResistanceAgainst`).
- **Defence rows by melee or ranged** (`when.attackModes`, `when.anyAttacker`); **a one-attack effect for a melee Strike** (`against: "melee"`); **a movement opportunity for one creature moving away** (`targetUuids`, `awayOnly`).
- **Shield Block for an interposed ally** (`shieldBlockFor`); **a declared ability for a ranged weapon group** (`rangedAbility`); **a hit moved onto another creature** (a check reaction's `redirect`).
- **Nothing changes with the core alone.** No migration.

## 3.721.15 — 4 December 2026: a thrown Strike that takes the bearer's melee benefits

Full notes in `release-notes-3.721.15.md`. Asked for by Graham (R-0068). Contains 3.721.14.

- **`flags.trg-prime.thrownAsMelee`:** melee-scoped conditionals reach a thrown Strike (Flying Blade), with a Conviction point when declared; `trgPrimeStrikeResolved`'s `meleeBenefits`.
- **Nothing changes with the core alone.** No migration.

## 3.721.14 — 4 December 2026: nine openings for Echoes of Steel's class feats

Full notes in `release-notes-3.721.14.md`. Asked for by Graham (R-0067).

- **More than one Conviction point a round** (`flags.trg-prime.convictionPerRound`).
- **An attack of opportunity on any move in reach** (`flags.trg-prime.opportunityOnMovement`), its hit's damage withheld as declared; `rollWeaponAttack`'s `opportunityRule`.
- **A bonus to the injury roll** (`flags.trg-prime.injuryRollBonus`); a critical reaction's `bleedBonus` and `reroll`.
- **The rage's rules** (`flags.trg-prime.rageRules`); helpers `isRaging` and `endRage`.
- **The environment** (`environmentalResistance`, `exhaustionDC`).
- **Thrown weapons:** a weapon rule's `thrownRangePenalty` and `thrownDamageAbility`.
- **Nothing changes with the core alone.** No migration. Not yet run in Foundry.

## 3.721.13 — 4 December 2026: two more openings for Echoes of Steel's racial feats

Full notes in `release-notes-3.721.13.md`. Asked for by Graham (R-0066). Contains 3.721.12.

- **An oversized grip** (`flags.trg-prime.oversizedGrip`, and a weapon's `oversizedOneHand`): one size larger in one hand, or two sizes larger in two, at a declared penalty.
- **Reactions while Flat-Footed once you have acted** (`flags.trg-prime.flatFootedReactions`); the combat stamps `actedInCombat` on each combatant at its first turn.
- **Nothing changes with the core alone.** No migration.

## 3.721.12 — 4 December 2026: six openings for Echoes of Steel's racial feats

Full notes in `release-notes-3.721.12.md`. Asked for by Graham (R-0065). D36 and D38 not built.

- **A declared armour check penalty reduction** (`flags.trg-prime.acpReduction`), read after Iron Walker and Armour Exemplar.
- **Ally-aura conditions:** `whileConscious` and `mustSee`.
- **A Strike that knows it is a Charge** (`rollWeaponAttack`'s `charge`), and a weapon rule's `baseDice`, `traits` and `rangeMultiplier`.
- **Trade-offs:** a waiver's `dc`, and options a character's item adds (`flags.trg-prime.tradeoffOptions`).
- **A critical reaction's `advantage`** on the injury roll.
- **Nothing changes with the core alone.** No migration. Not yet run in Foundry.

## 3.721.11 — 4 December 2026: three more openings for Echoes of Steel's Warmage spells

Full notes in `release-notes-3.721.11.md`. Asked for by Graham (R-0064). Contains 3.721.10.

- **`flags.trg-prime.damageReduction`:** one blow's HP damage reduced after its defences and before temporary HP; declarable by a spell's row.
- **A live emanation row with `freezeMembership: true`** keeps its members as cast.
- **`maxTimes` on a warp:** how many times the chooser sells it.
- **Nothing changes with the core alone.** No migration. Run live as GM and player (`live-testing-report-3.721.11.md`).

## 3.721.10 — 4 December 2026: three openings for Echoes of Steel's Warmage

Full notes in `release-notes-3.721.10.md`. Asked for by Graham (R-0063).

- **A repertoire limited to named schools:** `flags.trg-prime.repertoire.traitsAny` on a class item.
- **Casting rules for one class's spells:** `flags.trg-prime.classCasting` (armour tiers not prohibited; a cheaper Defensive Casting, optionally only with the focus in hand).
- **`registerStrikeSecondaryOffer`:** secondary damage offered once a Strike's HP damage has landed, joining the Strike's own secondary packets.
- **Nothing changes with the core alone.** No migration. Not yet run in Foundry.

## 3.721.9 — 4 December 2026: five openings for Echoes of Steel's Bravo

Full notes in `release-notes-3.721.9.md`. Asked for by Graham (R-0062).

- **`resolveAction`** can read one check a step higher (`degreeShift: "stepUp"`); **`rollWeaponAttack`** can raise a Strike's result a step (`criticalRaise`).
- **A check reaction** can add a bonus once the result is seen.
- **Two declarations on an effect:** `flatFootedTargets` (flat-footed to one attacker) and `opportunityOnApproach` (an attack of opportunity on a creature that moves adjacent).
- **Nothing changes with the core alone.** No migration. Run live as GM and player.

## 3.721.8 — 1 December 2026: an innate spell is cast at a PP equal to the level

R-0061 in `TRG_PRIME_REPAIR_LOG.md`. Warping comes out of the level; a spell's own effects read the level as its PP. Shape Of The Animal's form prompt names no price. Migration re-gated.

## 3.721.6 and 3.721.7 — 1 December 2026: conjuring by Effective Level

R-0059 and R-0060. Conjure spells and Animate Dead read a creature's Effective Level, and control levels count it. Migration re-gated.

## 3.721.5 — 30 November 2026: a sourcebook can add basic actions

Full notes in `release-notes-3.721.5.md`. Asked for by Graham, for Echoes of Steel.

- **`registerBasicActions`:** a module can add an action every creature has, belonging to no skill, with no check or with an Attack check.
- **`trgPrimeActionAttempt`** listeners can set what the attempt costs; **`trgPrimeActionResolved`** carries the ladder option chosen.
- **Nothing changes with the core alone.** No migration. Not yet tested live.

## 3.721.4 — 30 November 2026: Release changes a weapon's grip

Full notes in `release-notes-3.721.4.md`. Asked for by Graham.

- **Fixed:** Release's "Change Grip" button changed nothing. Release now lists each Hand & a Half weapon you hold and changes its grip, free and without provoking. A change to two-handed is refused while the other hand is full.
- **For sourcebooks:** `registerGripChangeRule` lets a module's own action take the change of grip over (Echoes of Steel's Change Grip), with `changeWeaponGrip` and `gripChangeCandidates` as helpers.
- **No migration.** Not yet tested live.

## 3.721.3 — 28 November 2026: a sheet you cannot edit can still be read

Full notes in `release-notes-3.721.3.md`. Asked for by Graham.

- **Read-only actor sheets:** an actor opened from a compendium, or one a player holds only Observer on, was stuck on its Summary tab. Its tabs now work, with the Attributes breakdown, Proficiencies and permanent-effects buttons. Every field and every button that changes the actor stays off.
- **Limited permission** is unchanged, and there is no migration.

## 3.721.2 — 28 November 2026: doubled aura effects are removed

Full notes in `release-notes-3.721.2.md`. Asked for by Graham. 3.721.1 passed live (`live-testing-report-3.721.1.md`).

- **The clean-up:** the ally-aura pass now removes every copy of an aura effect after the first, on each token, each time it runs. A scene from before 3.721.1 is put right as the GM opens it.
- **Nothing to run by hand,** and no migration.

## 3.721.1 — 28 November 2026: the first batch on a newly placed unlinked token

Full notes in `release-notes-3.721.1.md`. Found in live testing; Graham chose the one guard in the core. The finding is in `unlinked-token-batch-create-finding.md`.

- **Fixed:** overlapping ally auras no longer double on newly placed unlinked creatures after a reload.
- **The guard:** two or more items or effects created, or deleted, in one call on an unlinked token that holds no change of its own are now sent one row first. Every other call is unchanged.
- **Not repaired:** tokens in a world that already hold doubled aura effects.

## 3.721.0 — 28 November 2026: trained fists can deal their Versatile type by default

Full notes in `release-notes-3.721.0.md`. Asked for by Graham, for Inner Tempest's Powerful Fists. Needs Inner Tempest 1.1.2 to show.

- **A Versatile type dealt by default:** an `unarmedDamage` declaration may add `versatileDefault: true`. The Strike then offers the Versatile type first, ticked, as the normal type, and the fists' own subdual as the Versatile choice.
- **The damage button** on an Unarmed Strike reads trained fists as the Strike does. It dealt subdual and asked nothing.
- **Nothing else changes:** a world without Inner Tempest 1.1.2 plays as before.

## 3.720.1 — 28 November 2026: a token can be kept at its own size

Full notes in `release-notes-3.720.1.md`. Asked for by Graham. 3.720.0 passed live (`live-testing-report-3.720.0.md`).

- **"Keep this size":** a tick box under the Size row of a token's sheet and a prototype token's sheet. A ticked token is not resized by the Size link, a form, a frenzy or a companion's growth. Unticked, it takes its creature's Size again at once.
- **A kept prototype** hands the tick to every token dragged from it.

## 3.720.0 — 28 November 2026: a token is the size its creature is

Full notes in `release-notes-3.720.0.md`. Reported by Graham.

- **The Size link:** a creature's token takes its width, height and depth from its Size: Diminutive 0.4, Tiny 0.6, Small 0.8, Medium 1, Large 2, Huge 3, Gargantuan 4, Colossal 5.
  - A new token is created at that size, and the prototype token follows.
  - Any change of Size resizes the creature's tokens: the sheet, Size Alteration, a form, a frenzy or a companion's growth. The token returns when the effect ends.
  - Parties, vehicles and perils are left alone.
- **Distances:** the square a token under one square across stands in is read from its centre.
- **First run:** tokens are corrected as the GM opens each scene, and prototype tokens when the GM's client starts.

## 3.719.1 — 28 November 2026: an Effective Level of 0 can be stored

Full notes in `release-notes-3.719.1.md`. Asked for by Graham after the Fiends & Fables balance audit.

- **Effective Level 0:** the GM tab has an "Effective Level 0" tick box beside the Effective Level box. Ticked, with the box at 0, the creature is worth EL 0 in encounter building. Unticked, a 0 in the box still means "use the creature's level", so no existing actor changes and there is no migration.
- **Fiends & Fables 0.47.1** sets the marker on its 21 EL 0 creatures.

## 3.719.0 — 28 November 2026: the companion-module spell sweep, and HTML descriptions everywhere

Full notes in `release-notes-3.719.0.md`. All 230 Eldritch Arts, Pillars of Faith and Inner Tempest spells were cast from the player's seat. 3.718.3 passed live.

- **Narration:** a module spell's HTML description is printed as text, without its stat block or warping options. This fixes Dark Whispers, Observe the Weave and Message Rune.
- **Writ of Restraint, from a player's seat:** its "cannot use Reactions" stamp goes through the GM.
- **Restoration on another player's character:** the once-a-day record goes through the GM, so the cast no longer throws and leaves no Result card. Pillars of Faith's Nine-Herb Restorative, Soul Rebinding and Share Burden use the same row.
- **HTML descriptions:**
  - **Item sheets:** a module feat's or item's HTML description (1,855 compendium items) is shown as formatted text with an edit toggle, instead of as markup in a text box. Core plain-text descriptions keep their text box.
  - **Actor sheets:** the Pillars of Faith haunts' and the vehicles' HTML notes and biography are shown the same way.
  - **Cards:** the cards that print an item's own words keep its formatting rather than escaping or splitting it.

## 3.718.3 — 28 November 2026: the migration now recognises copies that carry a newer default

Full notes in `release-notes-3.718.3.md`. 3.718.2 passed live: False Health's three purchases give ×2 to ×5 (6, 9 and 15 temporary HP at Intelligence 3).

- **The pack-copy matcher:** a key that only one side has counts as equal when it is an empty default. Shock Bolt's `persistentOn: ""` and the like no longer make a copy look house-ruled, or leave a stale one unrepaired. The pass runs again (schema 3.718.3).

## 3.718.2 — 27 November 2026: False Health's multiplier warp

Full notes in `release-notes-3.718.2.md`. 3.718.1 passed live from the player's seat: Cure's surge, Size Alteration's weapons, and Darkvision on yourself.

- **False Health (Graham, Q2):** "+2 PP: increase the multiplier by x1 (max x5)" is now a count of up to three purchases, ×2 to ×5 (schema 3.718.2).
- **The migration report:** a spell's repair is checked against spells only, so the Nightvision *ability* is no longer listed as a house-ruled spell.
- **Q4 answered:** Secret spells stay as they are.

## 3.718.1 — 27 November 2026: Cure's surge, Size Alteration's weapons, and Darkvision on yourself

Full notes in `release-notes-3.718.1.md`. In the 3.718.0 player-seat re-check, no permission errors remained.

- **Cure (and Inflict), 3 AP:** heals every creature in the 30-foot radius. It no longer asks for "1 willing creature".
- **Size Alteration:** the target's weapons rise a die step for each size step (Graham), and fall with the reduce warp (schema 3.718.1).
- **Darkvision and Nightvision on yourself:** they now grant the ability. The caster's own spell of that name no longer counts as already having it.
- **Question:** Q4, conviction on a player's Secret spell.

## 3.718.0 — 27 November 2026: What casting every core spell as a player found

Full notes in `release-notes-3.718.0.md`. All 692 core spells were cast from the player's seat (`live-testing-report-3.718.0-core-sweep.md`).

- **Player casting on somebody else's creature:** 34 spells stopped partway (PP spent, no Result card) because one write on the target was refused. Every such write now goes through the GM's client. Eight new bounded relay actions cover charms, conjured items, spell records, granted Speeds and abilities, difficult terrain, condition stamps, forced movement and wall segments.
- **Nightvision:** it now grants Nightvision (the row named the ability, not its uuid), and its touch warp targets one creature.
- **Conjuration Shield:** it no longer makes everyone in its radius roll a Will save on casting; the save belongs to a later conjurer (schema 3.718.0).

## 3.717.1 — 27 November 2026: Three things the 3.717.0 live test found

Full notes in `release-notes-3.717.1.md`. In the 3.717.0 live test, all 16 cases passed (`live-testing-report-3.717.0.md`).

- **Split Spell:** its critical dice now step with the hit (2d6 → 2d4).
- **Unshakable:** the stale "cast by hand" note is gone from the pack and from owned copies (schema 3.717.1).
- **Imposing Will:** its card line ends with one full stop.
- **Question:** Q1, the caster's default tick in a beneficial area chooser.

## 3.717.0 — 27 November 2026: The metamagic that chooses who is affected

Full notes in `release-notes-3.717.0.md`. These are Graham's answers to O1–O8.

- **Automated (O4):**
  - **Aligned Spell:** choose one trait (+1 PP) or two (+2 PP); creatures with none of them are passed by.
  - **Imposing Will:** lets the paid-for creature type through mental, emotion and fear immunity.
  - **Selective Spell:** the caster excludes up to the number bought from what the area caught.
  - **Split Spell:** the same attack roll against the extra targets, at the stepped-down die; one attack for the multiple attack penalty.
- **Built (O5):** Geas's warps roll the unwilling creature's Will save and set 1 year or unlimited. Pass Without Trace's warp is a chosen 20-foot emanation within 20 feet.
- **Checked (O6):** Unshakable's touch warp is arcane only, judged on the caster's tradition.
- **Confirmed as built:** O1 (12 hours), O2, O3, O7 and O8.
- **Fixed:** Distant Spell's Ethereal +6 and Aligned Spell's "Divine Caster only" now read the caster's tradition, not the spell's list. The 3.716.0 retest's case 7 charged an arcane Wizard +6.
- **Live:** 3.716.1's Lingering Performance retest passed: no server error, "lingers" on the card, "fades" said once.
- **Migration:** owned Geas, Pass Without Trace and Unshakable copies are repaired; schema 3.717.0.

## 3.716.1 — 26 November 2026: A lingering performance ends cleanly, and says it lingers

Full notes in `release-notes-3.716.1.md`. Found by the 3.716.0 live retest, in which all 14 cases passed.

- **No server error** when a lingering performance ends. The turn clock and the world clock no longer both end the same spell.
- **The turn card** says a performance lingers, and for how many rounds, instead of calling it a lapse.
- **Harness:** `verify-spell-metamagic-rulings` 99, `mutate-spell-metamagic-rulings` 61.

## 3.716.0 — 26 November 2026: Metamagic does what it charges for

Full notes in `release-notes-3.716.0.md`. Graham's spell-matrix rulings U1–U12.

- **Temporal Extension** steps the effect's real clock, along Rounds → Minutes → 10 minutes → Hours → 12 hours, and sells only the steps left.
- **Reach** doubles a numeric range; **Widen** doubles the area; **Distant** moves a self-only spell onto the creature touched; **Heighten** is offered on every spell and counts for counteract.
- **Same-kind pairs are refused** before anything is spent (U8). **Component Mastery** and **Lingering Performance** are automated. **NPC saves** are rolled on the GM's client.
- **Warp ceilings:** Forbiddance, Unliving Vitality, Rapid Repair, Gravity Weapon, Magic Stone, and Shape Of The Wyrm (once). **True Seeing** and **Unshakable**'s touch warps now work. Owned copies are repaired.
- **Harness:** `verify-spell-metamagic-rulings` 91, `mutate-spell-metamagic-rulings` 54. The spell matrix's baseline went from 4,112 to 8.

## 3.715.1 — 26 November 2026: Tumble gives its Stride, asks for its enemy, and fails properly

Full notes in `release-notes-3.715.1.md`.

- **Pick the enemy:** Tumble asks which enemy, either past it or through its space (+2 DC). The DC is that enemy's Fortitude DC or Acrobatics DC, whichever is higher.
- **The Stride:** a passed Tumble arms its Stride at no further AP, with no reaction from that enemy.
- **A failure** ends the movement and offers reactions as if you had left your square.
- **Harness:** `verify-skill-tumble` 48, `mutate-skill-tumble` 35.

## 3.715.0 — 25 November 2026: the Spellbook's browsers filter by school and PP, and take several spells at once

Full notes in `release-notes-3.715.0.md`.

- **Menus:** Add to Book and Free Spell get School and PP menus. PP now sorts in number order on every picker.
- **Several at once:** both browsers take several spells at once. Add to Book is capped at the slots owed, holding the opening batch to PP 2. Free Spell asks the GM once for the whole selection.
- **Harness:** `verify-spellbook-picker` 32, `mutate-spellbook-picker` 13.

## 3.714.1 — 25 November 2026: Free Spell at any PP, and a Learned box

Full notes in `release-notes-3.714.1.md`.

- **Free Spell** keeps the tradition rule but offers spells at any PP.
- **Learned box:** Learn a Spell's additions get a box of their own, and their rows are marked "(learned)".
- **Harness:** `verify-spellbook-free` 38, `mutate-spellbook-free` 21.

## 3.714.0 — 25 November 2026: the Spellbook's Free Spell button

Full notes in `release-notes-3.714.0.md`.

- **Free Spell:** a new button on the Spellbook adds a spell for free with the GM's approval. Free spells are counted under their own **Free spells** box and take no slot.
- **GM authorisation** now carries any yes/no question. The off-turn strike's wording is unchanged.
- **Harness:** `verify-spellbook-free` 30, `mutate-spellbook-free` 15.

## 3.713.1 — 25 November 2026: a spell of several traditions is cast in its caster's

Branch `feature/ea-block11-seams`. Full notes in `release-notes-3.713.1.md`. Not published.

- **Graham's ruling (Eldritch Arts A11-16):** a target's save against a spell of several traditions is told only the caster's own, when it is one of them. Forbidden Magic, the Ascendan's beneficial-magic save and modules' tradition-scoped reactions follow. Single-tradition spells, castless sources and High Magic are unchanged.
- **Harness:** `verify-ea11-seams` 30, `verify-ea-block5a-core` 67 (H14), `mutate-ea-block5a-core` 48. The full 404-file verify sweep is green. A stale `mutate-spellbook-rename` anchor is restored.

## 3.713.0 — 25 November 2026: two seams for the Artificer

Branch `feature/ea-block11-seams`. Full notes in `release-notes-3.713.0.md`. Not published.

- **`registerWeaponEnhancement`** (C-EA11-1): one weapon's temporary attack row, damage, secondary packets and reload reduction.
- **`registerCraftingWorkModifier`** (C-EA11-2): the ranks and value a Create project's *time* is read from. The cost, check and DC are unchanged.
- **Pairs with** Eldritch Arts 0.18.0 (the Feat Additions). Inner Tempest and Pillars of Faith run unchanged.
- **Harness:** `verify-ea11-seams` 26; `verify-chapter6-gear-161-170` B2e extended.

## 3.712.4 — 24 November 2026: one Spellbook for every book caster

Full notes in `release-notes-3.712.4.md`; repair log R-0036.

- **Migration widened** and the schema stamp moved to 3.712.4. An owned Prayer Book becomes the Spellbook, and the Archivist's class copy grants it. An Archmage's or Spellblade's class copy gains the grant if its own is blank.
- **Pairs with** Eldritch Arts 0.17.3 and Pillars of Faith 0.13.3.
- **Harness:** `verify-spellbook-rename` 34, `mutate-spellbook-rename` 19.

## 3.712.3 — 24 November 2026: the Wizard's Spellbook is now the Spellbook

Branch `fix/core-spellbook-rename`. Full notes in `release-notes-3.712.3.md`; repair log R-0035.

- **Renamed:** the core gear item is now "Spellbook". The Wizard's `grantedGear` and the item's description follow it.
- **Migration:** owned copies are renamed, together with their grant stamp and the Wizard class copy's grant, so a re-run of grants gives nobody a second book. Only old values are changed. The schema stamp is now 3.712.3.
- **Harness:** `verify-spellbook-rename` 26, `mutate-spellbook-rename` 13.

## 3.712.2 — 24 November 2026: Flat-Footed with its own clock

Branch `fix/core-flatfooted-own-clock`. Full notes in `release-notes-3.712.2.md`; repair log R-0034.

- **Graham's ruling:** the end-of-turn removal of Flat-Footed applies "unless a local rule overrides it".
- **What changed:** a Flat-Footed carrying its own turn clock (`endsAtTurnEndOf` or `endsAtTurnStartOf`) is now left to that clock. Any other Flat-Footed goes at the end of its owner's turn, as before.
- **Found live:** Inner Tempest's Redirection Stance.
- **Harness:** `verify-turn-end-clock` 27, `mutate-turn-end-clock` 22.

## 3.712.1 — 23 November 2026: the Group Check summary's DC

- **Group Check summary:** now reads "DC 15, Hard (DC +2): 17", where it used to read "DC 15 (Hard (DC +2))". Found in the 3.712.0 live test, which passed 21 of 22 checks.
- **Notes:** `release-notes-3.712.1.md`; the live test is in `live-testing-report-3.712.0.md`.

## 3.712.0 — 23 November 2026: Party Sheet V2, Stage 5

Branch `feature/party-sheet-v2-stage5`. Full notes in `release-notes-3.712.0.md`; final report in `party-sheet-v2-final-report.md`; repair log R-0033.

- **Skills page:** members × the 26 core skills, from the prepared totals; +0, — and ? kept apart; best marked; sort and filter; a click runs the member's own roll.
- **Group Check (GM):** each member's own check through `TRGCheck`; individual results in the chosen visibility; no invented group rule.
- **Encounter:**
  - Import Combat, and an improved Add Selected Tokens, through one import list;
  - party members left out; defeated and friendly unticked; hidden included;
  - one creature per unlinked token, a linked actor once, never counted twice;
  - storage version 2, read from version 1 unchanged;
  - Clear asks first.
- **Notes tab:** `system.details.notes` with the v14 editor. The GM edits; players read.
- **R-0033:**
  - a change on the sheet writes only that field (a whole-form submit could write stale coin back);
  - live renders wait for the open editor.
- **Harness:** `verify/mutate-party-sheet-stage5` (61 / 34), and Stage 1–3 re-anchors where Stage 5 builds what they held back.

## 3.711.1 — 23 November 2026: Stage 4 live fixes

`feature/party-sheet-v2-stage4`. Full notes in `release-notes-3.711.1.md`; repair log R-0032.

- **Deposit Item:** the chooser read `form.elements.item` (the form's own `item()` method), so nothing was deposited. Fixed.
- **Players' drag-to-deposit:** it was ignored, because Foundry refused the drop on a sheet the player can't edit. Fixed.
- **Wording:** the GM's Give now reads "was given", not "took".
- **Item type labels:** added to `lang/en.json`. The Type column and item sheet titles no longer show "TYPES.Item.x".

## 3.711.0 — 23 November 2026: Party Sheet V2, Stage 4

Branch `feature/party-sheet-v2-stage4`. Full notes in `release-notes-3.711.0.md`; Stage 4 report in `party-sheet-v2-stage4-report.md`; repair log R-0031.

- **Inventory:** type, details, search and filter, open item, Take/Give with partial stacks, Deposit Item, and drag a row onto a member to give it.
- **Treasury:** Deposit Coin, Take Coin (players), Give Coin (GM), and Split Coin (GM). Split shows a preview, and the remainder stays in the treasury.
- **Transfer engine (`party-transfers.mjs`):**
  - one performing client, one queue per party;
  - destination first, source re-read, undo;
  - request ids refused twice;
  - a journal of unfinished transfers for the GM.
- **Changed:** the GM's drags are moves, not copies. Players take and deposit only through their own party members.
- **Harness:** new `verify/mutate-party-sheet-stage4` (125 checks / 39 mutations). Stage 1 W1–W3 and Stage 2 L5 re-anchored, with the same meaning.

## 3.710.3 — 23 November 2026: the Fatigue line says what changed

Branch `feature/party-sheet-v2-stage3`. Full notes in `release-notes-3.710.3.md`; repair log R-0030.

- **Found live on 3.710.2:** a Success with no Fatigue printed "-1" on the rest card, and "reduces by 1, to 0" on the standalone card. Both cards now say the change that landed, for example "Success — Fatigue 2 → 1" or "Success — no Fatigue to recover".
- **Harness:** `verify/mutate-rest-single-check` now has 34 checks and 18 mutations.

## 3.710.2 — 22 November 2026: one check for a whole rest

Branch `feature/party-sheet-v2-stage3`. Full notes in `release-notes-3.710.2.md`; repair log R-0029.

- **Graham's ruling:** a multi-hour rest makes one Healing Trance, one Power Recovery and one Fatigue Recovery check per character, not one per hour. So it raises one Conviction prompt per check, not one per hour.
- **Healing Trance's** multiplier covers every hour's Natural Healing. **Power Recovery's** bonus is paid once. **Fatigue** moves one step once.
- **Harness:** new `verify/mutate-rest-single-check` (26 / 11), driven through `performRestForActor`; two indentation re-anchors. No data change.

## 3.710.1 — 22 November 2026: what the 3.710.0 live test found

Branch `feature/party-sheet-v2-stage3`. Full notes in `release-notes-3.710.1.md`; repair log R-0028; live report `live-testing-report-3.710.0.md` (16 of 17 passed).

- **Award XP pressed twice** no longer opens a second chooser: the party's XP lock now covers the chooser too.
- **Harness:** stage-3 pair 66 / 25. No data change.

## 3.710.0 — 22 November 2026: Party Sheet V2, Stage 3 (the Party Actions)

Branch `feature/party-sheet-v2-stage3`. Full notes in `release-notes-3.710.0.md`.

- **Toolbar Rest, Travel, Begin Session and Award XP** for this party's members only, through the existing workflows. Group Check is reserved and not drawn until Stage 5.
- **Rest and Travel** take an optional participant list; with no argument (the macro, the scene control, the API) they're unchanged. Rows are keyed by position. `performRest` rests an actor once.
- **Every XP award from the sheet** shows a confirmation (shares, who is written and who only counted, the remainder) before the existing `awardPartyXP` runs, with the same members.
- **One at a time,** per party, on the pressing client.
- **Harness:** new `verify/mutate-party-sheet-stage3` (64 / 23); re-anchors in chapter8 and stage2; pins raised. No data change.

## 3.709.1 — 22 November 2026: what the 3.709.0 live test found

Branch `feature/party-sheet-v2-stage2`. Full notes in `release-notes-3.709.1.md`; repair log R-0026, R-0027; live report `live-testing-report-3.709.0.md`.

- **Players can use the Party sheet again.** Foundry v14 disabled every control on a sheet the user can't edit, so players couldn't switch tabs or press Take. This predates V2. The tabs, Take, Open, Find, Select and Roll Initiative are re-enabled; party-writing fields stay locked.
- **Resource steppers stop at the maximum** rather than storing a hidden excess.
- **Harness:** stage-2 pair 140 / 48. No data change.

## 3.709.0 — 22 November 2026: Party Sheet V2, Stage 2 (the Overview dashboard)

Branch `feature/party-sheet-v2-stage2`. Full notes in `release-notes-3.709.0.md`.

- **Overview, Inventory, Encounter** tabs (Skills and Notes in Stage 5, per Graham), and a **Party Actions toolbar** on every tab (Roll Initiative, Begin Session).
- **Summary:** members, APL (Chapter 12), the slowest land Speed (the travel rule), party coin.
- **Member panels:** HP/PP, DB, Init, saves, Speed, AP, Reactions, Conviction, conditions and effects; each the member's own prepared figure.
- **Controls:**
  - Open, Find (linked tokens only, stepped in a fixed order), Select (owned only), Roll Initiative (the system's roll);
  - GM: Apply Damage (the existing dialog), resource steppers, add or remove conditions via the actor's own toggle.
- **Live updates** for combats, combatants, tokens and scene changes.
- **Harness:** new `verify/mutate-party-sheet-stage2` (117 / 40); re-anchors; pins raised. No data change.

## 3.708.1 — 22 November 2026: what the 3.708.0 live test found

Branch `feature/party-sheet-v2-stage1`. Full notes in `release-notes-3.708.1.md`; repair log R-0023 to R-0025; live report `live-testing-report-3.708.0.md` (26 of 28 passed; the two failures are fixed here).

- **The roster's Remove button** now appears for the GM. A bare `isGM` inside the members loop was always false; this predates 3.708.0.
- **An unlinked token's base actor** is watched through the token (v14), so renaming the world actor updates the row live.
- **A taken stack joins the character's stack** again. The merge compared stored data with prepared data (`totalWeight`); this predates 3.708.0.
- "an affliction". **Harness:** stage-1 pair 120 / 51. No data change.

## 3.708.0 — 22 November 2026: Party Sheet V2, Stage 1 (foundation, live updating, security)

Branch `feature/party-sheet-v2-stage1`, from 3.707.3. Full notes in `release-notes-3.708.0.md`; repair log R-0021, R-0022.

- **Live Party sheets.** A member's HP, PP, level, conditions, items, name, portrait or deletion updates every open Party sheet showing it. One shared set of hooks, removed with the last sheet; unrelated actors render nothing; bursts coalesce; typing isn't interrupted.
- **One resolution per render**, in one batch, shared by Roster, Rewards, XP and Begin Session. Missing, failed and ineligible entries are reported, never removed automatically.
- **Item drops validated:** only loot types, quantity of at least 1, GM only (R-0021). **Players can't copy loot by dragging** (R-0022).
- **Visibility (Graham):** an NPC member's statistics only for a GM or an Observer of it; the Rewards tab is GM-only.
- **Foundry v14's own tabs** replace the sheet's copy of `selectTab`.
- **Harness:** new `verify-party-sheet-stage1` (115) / mutate (47); `verify-block38-rewards` I1 re-anchored; three harness seams recorded; version pins raised. No data change.

## 3.707.3 — 21 November 2026: what the 3.707.2 live test found

Branch `fix/stone-shield-range`, from 3.707.2. Full notes in `release-notes-3.707.3.md`; repair log R-0018 to R-0020; live report `live-testing-report-3.707.2.md`.

- **Stone Shield can be cast against its foe.** The range gate measured the targeted foe against "self" (the spell prints no range) and refused every cast, both the reaction and from the sheet.
- **Seer's Vision's glimpse lapses** at the end of the caster's next turn. It never expired before.
- **The shield's damage card** names the shield, not "no target".
- **Harness:** new `verify-live-findings-3707-2` (11) / mutate (8); four anchors re-anchored; version pins raised. No data change.

## 3.707.2 — 21 November 2026: "until the end of your next turn" ends at the caster's turn end

Branch `fix/next-turn-end-clock`, from 3.707.1. Full notes in `release-notes-3.707.2.md`; repair log R-0017.

- **"Until the end of your next turn"** ends as the caster's next turn ends, on every creature carrying it (Graham: "Yes"). A cast in the caster's own turn outlasts that turn. Enchanting Utterance, Seer's Vision and Shifting Step, and any module spell with that duration. Out of combat: 12 s, as before.
- **Harness:** new `verify-turn-end-clock` (21) / mutate (15); a few anchors re-anchored; version pins raised. No data change.

## 3.707.1 — 21 November 2026: "until the start of your next turn", and Stone Shield's one foe

Branch `fix/next-turn-start-clock`, from 3.707.0. Full notes in `release-notes-3.707.1.md`; repair log R-0015, R-0016.

- **"Until the start of your next turn"** ends when the caster's next turn starts, on every creature carrying it (Graham: "should end at the beginning of the characters turn"). It used to end at the next round's top or at the bearer's own turn. Covers Gust, Guidance, Invulnerability, Stone Shield, True Target and Weapon Surge, and any module spell with that duration. Out of combat: 6 s, as before.
- **Stone Shield** raised from the sheet needs exactly one targeted enemy ("Yes it should"). Refused before anything is spent; no target is refused too, where it used to spend its PP for nothing.
- **Data:** one pack record (`foes: 1`); owned copies, including 3.707.0's, repaired; migration re-gated to 3.707.1.
- **Harness:** new `verify-turn-start-clock` (29) / mutate (17); `verify-stone-shield` updated; pins raised.

## 3.707.0 — 21 November 2026: Stone Shield, fully implemented

Branch `fix/spell-stone-shield`, from 3.706.1. Full notes in `release-notes-3.707.0.md`; repair log R-0014.

- **The shield is real:** a miss by 1–4 from the chosen foe (Strike, spell attack, bomb, Spiritual Weapon) strikes it. Hardness 8 comes off, then the 15 Hits. At 0 the spell ends.
- **Offered as a reaction when attacked**, as Nimble Dodge is, and cast against the attacker. From the sheet, the cast asks about earth or stone and is refused on No before anything is spent.
- **The GM's "Damage the shield" button** takes area damage, or anything else, by hand (Graham's ruling). The +4 stays DB only, as printed.
- **Spiritual Weapon** now reads the defender's DB bonuses (it ignored every ward and `defenceDC` row).
- **Data:** one pack record changed; owned copies repaired (including pre-3.406.0 copies, which gave +4 against everyone); migration re-gated to 3.707.0.
- **Harness:** new `verify-stone-shield` (64) / mutate (23); 9 checks and 2 mutation anchors re-anchored; pins raised.

## 3.706.1 — 21 November 2026: what the 3.706.0 live test found

Branch `fix/live-test-3706-1`, from 3.706.0. Full notes in `release-notes-3.706.1.md`; repair log R-0012, R-0013; live report `live-testing-report-3.706.0.md`.

- **Combat Grapple's Grabbed** lasts as long as a Grapple Attack's: two rounds on the clock, not one.
- **An Attack of Opportunity** with a Thrown-trait weapon is a melee Strike, never a throw, even once the provoker has moved beyond reach.
- **Harness:** new `verify-live-fixes-3706-1` (11) / mutate (4); one expectation updated; pins raised. No data or migration change.

## 3.706.0 — 21 November 2026: Graham's answers to the player-perspective live test

Branch `fix/live-test-rulings`, from 3.705.2. Full notes in `release-notes-3.706.0.md`; repair log R-0006 to R-0011.

- **Whip, adjacent Trip:** made with a free hand ("Free hand"), not the Whip.
- **Combat Grapple** applies Grabbed on a hit, with its clock and the grabbed-by record ("Yes").
- **A player's conditions on the GM's creature** (found reproducing the above): the clock, the conditionals and who laid them are written by the GM's client. A player's Grapple used to throw a permission error and lose its outcome card.
- **Strike feats pay when their Strike is made** ("Yes"): no AP for a refused Strike or a cancelled choice. Quick Draw puts the weapon back.
- **Lunging Stance:** Attacks of Opportunity threaten as far as a Lunge reaches ("Please automate").
- **Reaction offers** are read only by the GM and the reactors' own players, and created by the GM's client when need be ("players should not be able to read this card"). Reactive Disarm and Savage Jaw are no longer public.
- **Lunge's tooltip:** unchanged ("No").
- **Harness:** new `verify-live-rulings-3706` (62) / mutate (29); eight checks re-anchored; pins raised. No data or migration change.

## 3.705.2 — 21 November 2026: the player-perspective live test's findings

Branch `fix/live-test-3705-2`, from 3.705.1. Full notes in `release-notes-3.705.2.md`; repair log R-0005; live report `live-testing-report-3.705.1-player.md`.

- **Lunge with an action feat** (Vital Strike, Distracting Strike, Combat Grapple, Quick Draw) now posts its Lunge card. It doesn't when the feat's Strike was refused.
- **Coup de Grace** prints the critical's severity, not "[object Object]". Against a critical-immune target it says "no critical".
- **Reactive Disarm** works in V14: the button threw on `game.user.updateTokenTargets`. The reaction is now used up only when the Disarm was actually taken, not when it was refused for reach or cancelled.
- **Disarm Block's** card follows its Disarm, so a refusal for reach no longer leaves "grabs for the weapon" in the log.
- **Harness:** new `verify-live-findings-3705-2` (32) / mutate (12); one check and two mutation anchors re-anchored; pins raised. No data or migration change.

## 3.705.1 — 20 November 2026: Lunge, revised

Branch `fix/feat-lunge`, from 3.705.0. Full notes in `release-notes-3.705.1.md`; repair log R-0004.

- **Graham's revised Lunge:** the action gains the Reach trait, with no −1. Asked, he chose the Reach trait whole: −2 at the extra 5 ft, none against an adjacent foe. Lunging Stance negates the −2. This replaces "-1 only for lunge".
- **Data and migration:** the feat's text is now Graham's wording, and both notes are reworded, in the pack and on owned copies. Both migration passes and the schema are at 3.705.1.
- **Harness:** `verify-lunge-3704` (72) / mutate (24); `verify-lunge-actions-3705` (66) / mutate (27); pins raised.

## 3.705.0 — 20 November 2026: reach for every attack action, and Lunge with any of them

Branch `fix/feat-lunge`, from 3.704.1. Full notes in `release-notes-3.705.0.md`; repair log R-0003.

- **Reach check (new; Graham: "Add reach check + Lunge"):** Trip, Shove, Disarm, Grapple, Shield Bash, Aid and Coup de Grace are refused, before any AP is spent, when the target is out of reach. They used to work at any distance.
  - Trip, Shove and Disarm use a trait weapon's reach.
  - A creature you already hold can always be Grappled.
  - Coup de Grace needs adjacency.
  - A reach weapon's −2 applies at the extended distance.
  - Disarm uses reach as a reaction too ("Yes disarm does use reach"). Guardian Defence's Aid and Offensive Parry's Shove are exempt; Escape is not measured.
- **Lunge** now asks which action: Strike, Double Slice, Charge, the manoeuvres, Shield Bash, Aid, Improvised Attack, or the action feats you have. It reaches 5 ft further at −1. Natural attacks can Lunge (rulings L2 and L3).
- **Data and migration:** Lunge's note reworded; the migration and schema are at 3.705.0.
- **Harness:** new `verify-lunge-actions-3705` (65) / `mutate-lunge-actions-3705` (26); 3.704 pair updated; five source anchors widened for the new `reachExempt` option and the Lunge scope.

## 3.704.1 — 20 November 2026: Lunge is −1 only

Branch `fix/feat-lunge`, from 3.704.0. Full notes in `release-notes-3.704.1.md`; repair log R-0002.

- **Graham's ruling ("-1 only for lunge"):** a Lunge's only penalty is its −1. The Strike gains Reach's +5 ft but never the Reach trait's −2. Lunging Stance removes the −1. Other reach weapons keep their −2.
- **Data and migration:** the two note effects are reworded in the pack and on owned copies (from 3.703.1 or 3.704.0 wording). The 3.704.0 fix rows are retired by `supersededBy`, which `apply-data-fixes` now honours on effect edits too. The migration and schema are at 3.704.1.
- **Harness:** `verify-lunge-3704` (70) / `mutate-lunge-3704` (24); pins raised to 3.704.1.

## 3.704.0 — 20 November 2026: Lunge strikes at reach

Branch `fix/feat-lunge`, from 3.703.1. Full notes in `release-notes-3.704.0.md`; repair history in `TRG_PRIME_REPAIR_LOG.md` (R-0001).

- **Lunge** now makes the Strike. It uses a wielded melee weapon and has the Reach trait: +5 ft, with the trait's −2 in that band. Lunge's −1 circumstance applies automatically. It used to queue a −1 tick-box and nothing else, so a foe 10 ft away was still refused as out of reach. The Strike pays its own 1 AP and is refused before cost if the foe is still too far. A weapon that already has Reach is refused, with the reason.
- **Lunging Stance** negates Lunge's −1 and the Reach −2 (reading L1, for Graham).
- **Data and migration:** the Lunge and Lunging Stance note effects are corrected in the pack and on owned copies. The owned-effect migration is re-gated to 3.704.0, and the schema is stamped 3.704.0.
- **Harness:** `verify-lunge-3704` (66) / `mutate-lunge-3704` (23); `verify-chapter6-gear-151-160` G6 and H3 re-anchored.

## 3.703.1 — 20 November 2026: the armour dialog, and the donning readings confirmed

Branch `release/3.703.1`, from 3.703.0. Full notes in `release-notes-3.703.1.md`.

- **The GM's armour dialog** no longer prints the AP twice for times in rounds ("5 rounds (15 AP) (15 AP)"). Found in the 3.703.0 live test.
- **Q1 to Q3 confirmed** by Graham ("Go with your recommendations"): donning provokes; Quick Donning's printed times are not doubled for a full suit; the shorter of Quick Donning and a rune stands. Comments only.
- **Harness:** `verify-armour-change-3703` 88 checks; `mutate-armour-change-3703` 28 mutations.

## 3.703.0 — 19 November 2026: the Manipulate Attack of Opportunity, and donning armour

Branch `release/3.703.0`, from 3.702.0. Full notes in `release-notes-3.703.0.md`.

- **Attack of Opportunity for a Manipulate action** is now offered when the action is taken, not before the AP gate. A cancelled or unaffordable Interact no longer offers foes an attack (found in the 3.702.0 live test).
- **Armour** takes the chapter's time, in both directions (Graham's R1 to R5). In combat a suit is a Donning or Removing task paid over the turns, with a Continue button; out of combat it's done at once with a time card, and the clock is not advanced. A helmet, bracers or greaves is a 1 AP Interact in combat. Quick Donning's result times the next donning or removal of you or an ally. Readings Q1 to Q3 are flagged for Graham.
- **Harness:** `verify-manipulate-aoo-3703` (15) / `mutate-manipulate-aoo-3703` (6); `verify-armour-change-3703` (85) / `mutate-armour-change-3703` (26). No data or migration change.

## 3.702.0 — 19 November 2026: Quick Draw, and drawing in combat is an Interact

Branch `release/3.702.0`, from 3.701.0. Full notes in `release-notes-3.702.0.md`.

- **Quick Draw** now draws a melee or thrown weapon you aren't holding and Strikes with it, for 1 AP, without provoking (ruled). The weapon is chosen, its grip asked and a free hand checked before any AP is spent. A refused Strike leaves the weapon drawn.
- **Drawing in combat** from the sheet (or the item sheet's Equipped box) is now the Interact action: 1 AP, the Manipulate gates, and an Attack of Opportunity offer. Putting away asks Drop (Release, free) or Sheathe/Stow (Interact). A GM may just set it. Out of combat nothing changes.
- **Harness:** `verify-quick-draw-3702` (28) / `mutate-quick-draw-3702` (18); `verify-held-change-3702` (37) / `mutate-held-change-3702` (18). No data or migration change.

## 3.701.0 — 19 November 2026: the Movement trait on spells, and the Storgar

Branch `release/3.701.0`, from 3.700.0 (Skirmish). Full notes in `release-notes-3.701.0.md`.

- **Movement trait** on 34 spells: those that move the caster or a target as part of the casting (Graham's rule), plus rulings C1 and C2 of `claude/movement-trait-spell-audit.md`. Dimension Door's misprinted "Move" now reads Movement.
- **Storgar:** a friendly Movement spell cast upon a Storgar rolls the DC 5 flat check, and on a failure it does not work on them. A save against a Movement spell gets the +2 racial bonus automatically.
- **Quickened "for Move"** can now pay for Swim, Crawl, Stand, Tumble, the jumps and the other Movement-trait actions.
- **Astral Drift (ruled):** casting a Movement spell is not a movement action. No code change; a test pins it.
- **Data and migration:** 35 declared pack fixes; 34 owned-copy trait repairs and the Storgar note repair; migration re-gated to 3.701.0.
- **Harness:** `verify-movement-trait-3700` (59 checks) / `mutate-movement-trait-3700` (29 mutations); full suite core 763/763 on the merged tree, modules at baseline; `verify-joint-audit-3699` E9 is now a gate floor.

## 3.700.0 — 19 November 2026: Skirmish

Branch `release/3.700.0`, from 3.699.0. Full notes in `release-notes-3.700.0.md`.

- **Skirmish** now grants its free Step. The 1 AP arms a Step with no AP and no reactions, and posts the Strike as a button on the card, so the two can come in either order. The card's Strike keeps the Step; any other action removes whatever half is left. Any Strike, melee or ranged.
- **Harness:** `verify-skirmish-3700` (33 checks) / `mutate-skirmish-3700` (15 mutations).

## 3.699.0 — 18 November 2026: rulings from the joint Codex / Fiends & Fables audit

Branch `release/3.699.0`, from 3.698.4. Full notes in `release-notes-3.699.0.md`.

- **Mindless creatures** are never collapsed by Intelligence, Wisdom or Charisma. The Mindless ethic counts for this rule, so the Skeleton Warrior and Skeleton Champion no longer fall unconscious. Gaining the trait or the ethic re-runs the rule at once.
- **RD-03:** the Swim/Climb speed +4 applies only to the Swim and Climb actions; sheet totals match the printed blocks.
- **RD-04:** Keen Sense's +2 is on the Perception total; Acute Sense stays a row on the check.
- **RD-01:** Eternals have no Death State.
- **CO-02 / RD-08:** Oozes are immune to precision damage and disease.
- **CO-01:** a printed-range sense ("Darkvision (60 ft.)") is no longer granted a second time.
- **Data and migration:** three declared pack fixes; owned Eternal types and Ooze immunity effects repaired; migration re-gated to 3.699.0.
- **Harness:** `verify-joint-audit-3699` (34 checks) / `mutate-joint-audit-3699` (16 mutations), `verify-chapter1` 302 checks.

## 3.698.4 — 18 November 2026: version bump so Foundry offers the update

No code or data change from 3.698.3. Published so worlds on 3.698.1 or earlier see an update in Foundry. Graham asked for it on 18 November.

## 3.698.3 — 18 November 2026: two faults found by the live Flame Blade cast

Branch `audit/release-3.698.3`, from 3.698.2. Merged to `main` and published on 18 November, after a live re-test.

- **No Customise dialog for a conjured weapon.** Casting Flame Blade opened "Customise Scimitar", offering quality, materials and runes for a one-minute blade. Eldritch Weapon and Shadow Weapon did the same. `shouldOfferCustomisation` now skips any weapon a spell conjured.
- **The cast card names a fire blade correctly.** It read "Scimitar of pure force — fire damage"; it now reads "Scimitar (Flame Blade) — fire damage". Force blades keep their wording.
- **Harness:** `verify-audit-3698` / `mutate-audit-3698` now 46 checks / 35 mutations.

## 3.698.2 — 18 November 2026: the caster is always proficient with Flame Blade

Branch `audit/release-3.698.2`, from 3.698.1. Published with 3.698.3.

- **Flame Blade (Graham: "Flame blade does not need martial proficiency. The caster is always proficient."):** the conjured blade carries a `casterProficient` mark, so there is no −4 for a caster without martial weapons. A Scimitar bought in a shop has no mark and is judged as before. Eldritch Weapon is unchanged.
- **Pack and migration:** Flame Blade's row gains `casterProficient: true`. The owned-copy repair keeps one entry for the field: its `to` is the final row, and 3.698.1's row is listed as `alsoFrom`, so copies already updated in 3.698.1 are updated again. Migration re-gated to 3.698.2.
- **Harness:** `verify-audit-3698` / `mutate-audit-3698` now 43 checks / 32 mutations.

## 3.698.1 — 18 November 2026: Flame Blade's blade

Merged to `main` with Graham's approval, together with 3.697.0 and 3.698.0.

- **Flame Blade (U12, ruled "fire"):** casting puts a conjured Scimitar in the caster's hand for the spell's minute. It deals fire damage, so its criticals are fire criticals, and attacks with Spellcraft −2 in place of the attack bonus. It is removed when the spell ends.
- **Conjured weapons:** a row can now name its weapon (`weapons: ["Scimitar"]`) and roll on Spellcraft (`attackBase: "spellcraft"`, `attackAdjust`). The shaping dialog names the spell's own damage type instead of always saying force. Eldritch Weapon and Shadow Weapon are unchanged.
- **Attack:** a new `spellcraftAttackRow` (combat/attack-base.mjs) replaces the attack bonus, and the Finesse, declared-ability and ranged-Dexterity swaps it stands in for, with one named row.
- **Migration:** re-gated to 3.698.1, so owned Flame Blades get the blade.
- **Harness:** `verify-audit-3698` / `mutate-audit-3698` now 37 checks / 26 mutations. `verify-spell-range`, `verify-spell-book-fields` and `verify-ranged-ability` re-anchored on the 3.698.0 Flame Blade ruling, which the targeted 3.698.0 run had not reached.

## 3.698.0 — 18 November 2026: Graham's rulings on the audit

Branch `audit/release-3.698`, from 3.697.0.

- **Level drop:** levelled grants above the new level are taken back, with a notification (U1). This covers class abilities, feats and spells, an ability's spells and a school's specialist spells.
- **Flame Blade:** no range, no targets (R3).
- **Ability Enhancement:** once per four levels, enforced (R7).
- **Migration:** re-gated to 3.698.0, for Flame Blade's owned copies.
- **Harness:** `verify-audit-3698` / `mutate-audit-3698` (21 checks / 15 mutations).

## 3.697.0 — 17 November 2026: the core automation audit

Branch `audit/fixes` → `audit/release-3.697`, from 3.696.3. Merged to `main` with 3.698.1.

### Fixed
- **Fast Movement (familiar):** +15 ft to every speed the familiar has. The item said "Applied automatically", but nothing applied it.
- **Energy Resistant, Ability Enhancement, Speak in Tongues, General Adeptness (familiar):** the Use button each item promised now works.
- **Spell Battery (familiar):** the familiar is a +1 Spell Adder within 30 ft. It was never read, because it sits on the familiar rather than the caster.
- **Changing Lungs:** the caster no longer drowns (the `waterBreathing` marker Water Breathing already uses).
- **Long Arm:** +5 ft reach, through a new `longArm` marker read where reach is set from size.
- **Inner Focus:** waives the -2 and the +10 fumble for casting without the focus, through a new `innerFocus` marker.

### Data and migration
- **Pack edits:** three spell rows, declared in `tools/data-fixes.json` and `module/data/pack-repairs.mjs`.
- **Migration:** the pack-copy pass and `TRG_SCHEMA_VERSION` are re-gated to 3.697.0. A world migrating from 3.696.3 repairs owned copies of the three spells and nothing else. Copies a GM has edited are left alone.

### Harness
- **New:** `tools/regression-suite.mjs`, the system-wide regression run (core plus Pillars of Faith, Inner Tempest and Eldritch Arts), resumable.
- **New:** `tools/audit-inventory.mjs`; `tools/live/advancement-sweep.js` (test worlds only); `verify-audit-3697` / `mutate-audit-3697` (35 checks / 32 mutations).
- **Version pins:** 3.697.0 in 54 harness files. `package-lock.json` brought into line (it had stayed at 3.694.0).

### Documentation
- `TRG_CORE_AUTOMATION_AUDIT.md`, `TRG_CORE_REPAIR_REPORT.md`, `TRG_CORE_RULES_AUDIT.md`, `TRG_CORE_TEST_REPORT.md`, `TRG_CORE_MODULE_COMPATIBILITY.md`, `TRG_CORE_UNRESOLVED.md` and `TRG_CORE_API_REFERENCE.md`.
