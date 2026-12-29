# TRG Prime 3.721.122 — moving items between sheets (R-0200)

29 December 2026. No migration, no compendium changes. The schema version stays at 3.721.95.

- **Goods can be picked up.** Every weapon, armour, shield, piece of gear, consumable and stack of ammunition on a character's or creature's sheet can be dragged by whoever owns that actor, and the party's rows by the GM. No row could be before: the party sheet accepted a drop, but nothing could be dragged to it.
- **Send to Party** on the Items tab lists what the actor carries, and its coin, with a tick and a number for each. A creature's are all ticked to begin with; a character's are not. A GM's send makes one chat card for the lot.
- **Right-click a row** of an actor sheet for Open and Send to Party. With Shared Library 0.10.0, publishing to the Shared Library is there too.
- **A drop on another sheet moves the item.** From another character or creature it asks Move or Copy (Copy is the GM's), and how many of a stack. From the party to a character it is a withdrawal, with its chat card. From a compendium or the Items list it adds the item, as before.
- **Natural weapons and what a feature grants stay** with their owner, as on the party sheet. The list says which.
- **The sheet keeps its place.** It used to jump to the top of the tab after any change to the actor.

## Live

Test world, 29 December 2026 (Foundry build 371), on temporary actors, since deleted.

- With the mouse: rope dragged from an NPC to the party sheet, 2 of 5 sent, 3 left. (The browser tool's drag did not always deliver its drop, so the drags after it were made by sending the same browser events to the same rows.)
- NPC to character: 1 of a stack moved; a sword moved; a sword copied; granted claws offered Copy alone. A drop on the same sheet asked nothing.
- Party to character: asked first as the character was outside the party, then moved.
- Send to Party: an NPC's rope, wand and coin went with one card; the wand arrived unequipped with its charge. The same from an unlinked token, whose base actor kept its own goods.
- As a player: only their own character's rows could be dragged and only it had the button; right-click and Send to Party worked, with the usual card.
- A sheet scrolled half way down stayed there after a change.
