# TRG Prime 3.721.23 — 6 December 2026

One repair, as ruled by Graham on 6 December 2026 (R-0076). Contains 3.721.22.

## Flourish is once a turn, whoever's turn it is

Graham: "An action with the flourish trait can only be used once per turn. Therefore if it is used at any point during a turn, it should always be available again for the following turn."

A creature's Flourish record was cleared only as its own turn began. A Flourish used on your own turn therefore refused a Flourish reaction on every other creature's turn for the rest of the round. Found live with Echoes of Steel 0.12.0: Drunken Footwork refused after Pitfighter's Precision; Leverage the Blade refused after Warding Tip.

Now, as any turn of an encounter starts, every creature in it has its Flourish count cleared. Nothing else in the record changes: Open, Defence, Teleportation, Word and the multiple attack penalty remain the creature's own turn's.

A surprised creature's skipped turn in a surprise round counts as a turn for this.

Files: `combat/turn-records.mjs` (`clearFlourishRecords`), `documents/combat.mjs`.

## Testing

- `verify-fixes-3721-23` 11 checks; `mutate-fixes-3721-23` 11 mutations, all caught.
- All 441 verify files pass, none re-anchored.
- The 122 mutation files that name a changed file were run in worktrees: all caught.
- **Run live on 6 December 2026** in the Test world with Echoes of Steel 0.12.1, as GM: Piercing Step on the Longarm's own turn, and a second refused that turn ("you may only use one Flourish action per turn"); as the next creature's turn began the Flourish count was 0 with the attack count and the rest unchanged; Drunken Footwork was then allowed on that creature's turn, a second refused within it, and the count cleared again at the turn after. No defect found.
