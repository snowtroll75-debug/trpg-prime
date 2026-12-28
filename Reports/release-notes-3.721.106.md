# TRG Prime 3.721.106 — a player's ability that gives immunity after its save (R-0179)

28 December 2026. No migration, no compendium changes. The schema version stays at 3.721.95.

- An ability whose save leaves the target immune for a time (Howl and its like) records that on the target. The record was written directly, so a player using one on a creature they do not own got the save roll and nothing after it: no damage, no condition, no card. It now goes through the Gamesmaster's client, as the damage and conditions already do.
- Two more records on the target were written the same way and are changed with it: a strike rider's immunity, and an escalating drain's tally.

## Live

Foundry v14 build 367, world "Test", 28 December 2026, as PC Tester on a creature the player does not own: a 3d6 basic Will ability with ten minutes' immunity did its damage, laid Frightened 2, posted its card and spent one use; pressed again, the card says the creature is still immune. Before the fix the same use stopped after the save. The two Strike records were not driven live.

## Checks

- `verify:names`, `verify:callers` and `verify:self` pass. The backlog of rules without callers shrinks by one (`performRelay`).
- `verify-fixes-3721-106` (12 checks) passes; `mutate-fixes-3721-106`: all 4 mutations caught.
- All 521 per-rule verify files pass, `verify-checks-read-source` included.
- The 50 mutation files that touch the three changed files pass, two of them re-anchored to the longer list. The others were not run again.
