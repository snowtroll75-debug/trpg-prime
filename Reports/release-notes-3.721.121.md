# TRG Prime 3.721.121 — a charged item's PP (R-0199)

29 December 2026. No migration, no compendium changes. The schema version stays at 3.721.95.

- Some wands and staves read "NaN/12 PP" on the Items tab. Changing anything in such an item's own window had wiped its charge: the window drew the two "Uses" boxes ordinary gear has, and saved them, empty, over the wand's single figure.
- A wiped item could be cast from without running out. Casting from it, or a daily recharge, could then turn "NaN" into 0.
- An item that was wiped now reads as full, because its true charge is not kept anywhere. Set the right figure in the item's window if you know it. An item with a true 0 stays at 0.
- A charged item's window has Power Points Held and Maximum Power Points in place of Uses and Maximum.

## Live

Test world, 29 December 2026 (Foundry build 371).

- Before: a price change on a new Wand of Cure turned its 6 into an empty pair, "NaN/6 PP"; a daily recharge made that 0/6.
- After: six wiped items on two characters read full, one of which had read a false 0. On a copy: a price change kept the charge; 5 typed into Power Points Held was stored as 5; a 4 PP spend took a wiped wand from 12 to 8; one at 0 stayed 0, and a daily recharge took it to 2 and the 5 to 7. Ordinary gear kept its Uses and Maximum through an edit.
