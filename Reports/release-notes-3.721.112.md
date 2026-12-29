# TRG Prime 3.721.112 — a grip button (R-0186), and sourcebook icons (R-0187), the Class column (R-0188), and grant-only spells (R-0189)

29 December 2026. No migration, no compendium changes. The schema version stays at 3.721.95.

- A weapon with the Hand & a Half trait shows a button on its row while it is held: **1H** or **2H**, its grip now. Press it to change.
- In combat the first change each round is free and provokes nothing. Another that round is the Interact action, as drawing a weapon from the sheet is: 1 AP, it provokes from enemies in reach, and a condition that forbids Interact forbids it. The Gamesmaster is asked whether to take the action or just set it.
- Out of combat it is free.
- If the other hand is full, the two-handed grip is refused and nothing is spent.
- Release changes grip for free every time, as Chapter 4 prints, and is not counted. Echoes of Steel 0.22.4's Change Grip and the button share the one free change a round.

**Sourcebook icons.** Echoes of Steel 0.22.4, Dreams & Shadows 1.0.3, Inner Tempest 1.1.4 and Eldritch Arts 0.19.1 give their feats, spells and abilities the core's artwork in the book's own hue. Items already on a character or in the Items tab keep the picture they were dropped with, so the acting Gamesmaster's client gives them the new one when the world opens: only where the item has a placeholder or the core's picture, and only the picture. An unlinked token's own additions are not reached.

**The Class column.** On the Skills tab, the figure beside each class skill's box was the full Class Bonus even where Jack of All Trades reduces it. It is now the figure the total uses.

**Spells only a feat grants.** Echoes of Steel's "Cure (Celestial Resonance)", "Entangle (Rockbinder)" and "Concealing Terrain (Sand Veil)" were offered to any caster choosing spells. A spell declared `flags.trg-prime.grantOnly` now is not. The feat still grants it, and Add Spell on the Magic tab still lists it.

## Live

Test world, 29 December 2026, with Echoes of Steel 0.22.4, Dreams & Shadows 1.0.3, Inner Tempest 1.1.4 and Eldritch Arts 0.19.1.

- Grip, as a player: free out of combat; in combat the first change free, the next 1 AP on an Interact card. After Change Grip had been used, the button cost 1 AP (one shared count). Free again the next round. Refused, unpaid, with a tower shield in the other hand. The GM's second change asks: Interact, just set it, or cancel.
- Release, with Echoes of Steel on, drops the item for free and was not counted.
- Class column, a 1st-level Dilettante: +1 on 25 skills, +2 on the Current Obsession.
- The repertoire pick and a 20th-level cleric's daily list offer none of the race-only copies; Add Spell does.
- Every feat, spell and ability in the five sourcebooks shows its book's icon, as do the 300 such items characters in the world already have.

## Checks

- `verify-fixes-3721-112` (23 checks) passes; `mutate-fixes-3721-112`: all 12 mutations caught.
- All 526 per-rule verify files pass (`verify-checks-read-source` and `verify` themselves were not run). `verify-`/`mutate-fixes-3721-4`, `-fixes-3721-33`, `-fixes-3721-49`, `verify-chooser-index-fields` and `-held-change-3702` pinned the old lines and were re-anchored.
