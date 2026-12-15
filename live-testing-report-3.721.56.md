# Live testing report — 3.721.55 and 3.721.56 (15 December 2026)

Test world, GM "Testing Dude". The world was snapshotted first and restored exactly afterwards: 20 actors, 18 tokens, 3,281 messages, world time 122, paused. The throwaway character "ZZ TEST 56", a copy of Test Arcanist, was deleted. The Custom Magic Items compendium is unchanged (3 items).

## 3.721.55
- **Caster Level:** Test Arcanist (a level 8 Fighter with Arcane Knight) shows Caster Level **4** on the Magic tab, read-only, with the tooltip "From Arcane Knight: half your level, rounded up (caster level 4)." It used to show the hand-set box, reading 0.
- **Specialist Skills:**
  - Add Specialist Skill → "name it yourself", typing "Sailing", adds Sailing.
  - Clicking its name on the sheet and typing renamed it to Seamanship, with no roll window; the change was saved.
  - The dice button still opens the roll.

## 3.721.56 — the Wondrous Item Builder
- **Pricing on screen.** A six-ability item on the new screen, each line showing its level and how it was priced in words:
  - +2 item Fortitude (8 − 2 + 1 = L7, 3,000 gp)
  - +2 Stealth, Sneak only (L6)
  - +1 Strength and Constitution, Fighters only (5 + 2 − 1 = L6)
  - Medicine +2, 1/day (L7)
  - DB +1 against ranged (L5)
  - Energy resistance: fire and cold (L8)
  - Total **15,450 gp, level 11**. Built, with the chat card, the description, Invested, and the build stored.
- **What it did, invested and worn:**
  - Fortitude 14 → 17 (+2 item, +1 from the raised Constitution); Strength and Constitution +1. Will and Reflex unchanged.
  - Stealth unchanged in the pool. The Sneak roll offers "+2 status — Test Mantle — Sneak", ticked; Hide offers nothing.
  - DB unchanged in the pool; +1 against a ranged attack, 0 against melee or a spell.
  - Resistances: cold, fire.
  - Medicine off. The item's Use, "1/1 left", put Medicine 0 → 2 for 1 minute and spent the use; the label then read "used up today". When the minute was up the bonus went. Daily preparation renewed the use.
- **Edit build** (item sheet): reopened on the build with everything as built. Adding Will to Ability 1 repriced it to two saves (L8, 4,200 gp); the item became level 12, 16,650 gp, and Will went 7 → 9.
- **Off the table:** a Medicine +1, Recall Knowledge only, Elves only, 1/day line came to level 0. It was shown as "not priced" with the reason, and Build was disabled.
- **Works without investment:** an item built with it had no Invested trait.

## Found and fixed during the test
1. Choosing "A class" under "Who may use it" redrew the line as "Anyone" before a class could be picked.
2. The Build and Cancel buttons floated over the scrolling list. Now only the list scrolls.
3. Ticking a skill action with a capital in its key (Recall Knowledge) was lost on the next redraw (the key was lower-cased).
4. A built wondrous item was no longer offered to the Custom Magic Items compendium. The offer is back; tested and declined.

## Noted, not changed
- Items built before 3.721.56 keep their old abilities. Test Arcanist's own "Belt of Durability" still reports "physicalResistance 1 (bludgeoning) — apply by hand"; rebuilding it in the new builder would make the resistance work.
- Foundry shows the system version as 3.721.54 until it is restarted; the new code was running after a reload.
