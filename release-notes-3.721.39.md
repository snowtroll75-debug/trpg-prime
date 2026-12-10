# TRG Prime 3.721.39 — a levelled alchemical item says its level; Use buttons for elixirs, herbs, oils and poisons

10 December 2026. Contains 3.721.38. Built on branch `fix/alch-level-names-use`.

## R-0097 — the level in the name

**Asked by Graham:** "if an item is created at a higher level this needs to be represented in brackets in the item name so Health (3), Health (5) etc. Otherwise how does the player know which is which."

- **An alchemical item made above its base level is named for it.** Health at level 5 is **Health (5)**. The base level keeps the plain name (Health), as ruled. Speed, whose extra levels buy a choice, also names the choice: **Speed (6: +10 ft, 1 minute)**.
- This applies whether the item is added at a level, bought at one, dropped in at one or re-crafted with Craft at Level. Re-crafting replaces the bracket; crafting back to the base removes it.
- **Items already levelled are renamed when the GM runs Migrate World**, as ruled. Only items still carrying the compendium's own name are touched; anything named by hand is left alone. The GM gets a card listing what was renamed.

## R-0098 — Refresh from Compendium keeps a levelled item's level

- The GM's compendium refresh used to reset a levelled alchemical item to its base level and price (Health at level 5 back to level 1, 25 gp). It now keeps the level and price, and refreshes everything else as before.

## R-0099 — Use buttons on elixirs, herbs, oils and poisons

**Asked by Graham:** "there is no button to use a Health elixir and this may affect others."

- **Every alchemical item except a bomb now has a Use button.** None ever had one: the sheet only gave the button to consumables that were not alchemical, even though using them has worked since 3.577.0.
- The button is **Drink** for an elixir, **Apply** for an oil or poison and **Use** for a herb. Its tooltip, and the line under the name, says what the item does at its level, e.g. "Drink: heals 3d6+6".
- A bomb keeps its Throw button.

## Migration

The world schema is raised to 3.721.39, so the GM is asked to **Migrate World** once. The only step is the renaming above.

## Testing

- 320 harnesses pass, including the new `verify-fixes-3721-39` (33 checks) and `mutate-fixes-3721-39` (25 of 25 caught). Two older harnesses that pinned the schema version were updated to accept 3.721.39.
- Live-tested in the Test world:
  - Migrate World renamed a plainly named level-5 Health to "Health (5)" and an existing level-7 Health to "Health (7)", and left a hand-named one alone.
  - Elixirs, herbs, oils and poisons show their Drink, Use or Apply button; a bomb doesn't.
  - Drinking Health (5) from the button healed 15 HP (3d6+6).
  - Craft at Level renames up and back down.
  - The compendium refresh keeps a levelled item's level and price.

Details in the repair log, R-0097.
