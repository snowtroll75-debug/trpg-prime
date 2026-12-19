# TRG Prime 3.721.38 — consumables stack; alchemical items are added at a level

10 December 2026. Contains 3.721.37. Built on branch `feat/stack-and-alch-level`.

## R-0095 — consumables and ammunition stack

**Asked by Graham:** "consumable items of the same type should have their quantities stack on the sheet", on the party sheet too.

- **A consumable or ammunition joins a matching row.** Adding a second Health elixir raises the first row to 2 instead of adding another row. This applies to anything dropped on a character or the party, and to the picker's Add and Buy.
- **Only the same item merges.** Name, type, level, price and everything else must match; only the quantity and carry state (equipped, stowed, invested) may differ. A Health at level 3 is its own row beside a Health at level 1, and an arrow coated in oil stays apart from plain arrows.
- **Gear, weapons, armour and shields keep their own rows**, as ruled.
- **Existing duplicate rows are left as they are**, as ruled. Only what is added from now on stacks.

## R-0096 — an alchemical item is added at a level

**Asked by Graham:** an alchemical item could only be added at its base level, and raised afterwards, which skipped paying the higher level's price. A Health elixir is level 1 and heals 1d6+2; every 2 further levels heals another 1d6+2.

- **Adding one asks its level.** The 18 alchemical items that print a "Higher Level" ladder (Health, Antitoxin, Anti-Plague, Leaping Juice, Speed, the bombs, Armourguard and the rest) ask which level when added. Each choice shows its price and what it does at that level, e.g. "Level 3 — 85 gp — heals 2d6+4".
- **Only the levels that improve the item are offered** (Graham's follow-up ruling): Health 1, 3, 5 … 19; Acid 1, 4, 7 … 19; Leaping Juice, which improves every level, all of them. Health level 2 is no longer offered at 50 gp to heal what level 1 does.
- **Buy charges that level's price**, from the alchemical cost table.
- **Dragging one in asks too**, on a character's sheet and the party sheet. Only an item from a compendium or the Items sidebar is asked; one dragged from another character or the party keeps the level it was made at. Cancelling adds nothing.
- **Craft at Level offers the same list**, from the same code.

## Testing

- 278 of 278 harnesses pass, including the new `verify-fixes-3721-38` (47 checks) and `mutate-fixes-3721-38` (37 of 37 caught).
- Live-tested in the Test world:
  - character and party drops ask the level and stack;
  - a different level gets its own row; gear keeps separate rows; ammunition stacks;
  - Cancel adds nothing;
  - a drag between characters keeps its level without asking;
  - the picker's Buy charges the chosen level's price (85 gp for Health at level 3) and joins an existing stack;
  - Craft at Level works as before.

Details in the repair log, R-0096.
