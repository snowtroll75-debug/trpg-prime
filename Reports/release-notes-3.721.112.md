# TRG Prime 3.721.112 — a grip button (R-0186), and sourcebook icons (R-0187)

29 December 2026. No migration, no compendium changes. The schema version stays at 3.721.95.

- A weapon with the Hand & a Half trait shows a button on its row while it is held: **1H** or **2H**, its grip now. Press it to change.
- In combat it is the Interact action, as drawing a weapon from the sheet is: 1 AP, it provokes from enemies in reach, and a condition that forbids Interact forbids it. The Gamesmaster is asked whether to take the action or just set it.
- Out of combat it is free.
- If the other hand is full, the two-handed grip is refused and nothing is spent.
- Release still changes grip for free, as Chapter 4 prints, and Echoes of Steel's Change Grip keeps its own price.

**Sourcebook icons.** Echoes of Steel 0.22.4, Dreams & Shadows 1.0.3, Inner Tempest 1.1.4 and Eldritch Arts 0.19.1 give their feats, spells and abilities the core's artwork in the book's own hue. Items already on a character or in the Items tab keep the picture they were dropped with, so the acting Gamesmaster's client gives them the new one when the world opens: only where the item has a placeholder or the core's picture, and only the picture. An unlinked token's own additions are not reached.

## Live

Not yet run in Foundry.

## Checks

- `verify-fixes-3721-112` (17 checks) passes; `mutate-fixes-3721-112`: all 8 mutations caught.
- All 526 per-rule verify files pass (`verify-checks-read-source` and `verify` themselves were not run). `verify-`/`mutate-fixes-3721-4`, `-fixes-3721-33` and `-held-change-3702` pinned the old lines and were re-anchored.
