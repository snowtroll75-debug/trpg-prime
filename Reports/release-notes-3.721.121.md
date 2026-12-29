# TRG Prime 3.721.121 — a charged item's PP (R-0199)

29 December 2026. No migration, no compendium changes. The schema version stays at 3.721.95.

- Some wands and staves read "NaN/12 PP" on the Items tab. Changing anything in such an item's own window had wiped its charge: the window drew the two "Uses" boxes ordinary gear has, and saved them, empty, over the wand's single figure.
- A wiped item could be cast from without running out. Casting from it, or a daily recharge, could then turn "NaN" into 0.
- An item that was wiped now reads as full, because its true charge is not kept anywhere. Set the right figure in the item's window if you know it. An item with a true 0 stays at 0.
- A charged item's window has Power Points Held and Maximum Power Points in place of Uses and Maximum.

## Live

Not yet installed.
