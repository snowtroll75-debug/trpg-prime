# TRG Prime 3.721.18 — 5 December 2026

The GM moves freely, asked (R-0071). Contains 3.721.17.

## The ruling

The live test of 3.721.16 found a GM unable to drag a creature in Ironwall Stance on its own turn: the core counts a move of a creature on its turn as the creature's own, which is how the GM runs NPCs and how their AP is charged. Graham: "The GM should always be able to freely move an icon." Asked whether such a move should be refused, charged or free: "Ask each time".

## What changes

- A drag or keyboard move **by the GM** that any of the move rules would refuse (space, a bind, a condition, an aura, a forbidden action, Speed, Full Defence, an armed action's limits, too little AP) is refused as before, and the GM is asked, with the rule's own reason: **Move anyway** or **Cancel**.
- **Move anyway** moves the token to the same place as a GM placement: no AP charged, no reaction offered.
- **Stasis** asks the same way (it refused any move by anyone).
- A player's move, a move the system writes itself (forced movement, teleportation) and a GM move no rule refuses are as before. Modules can honour the answer through `module/combat/gm-move.mjs` (see the API reference).

Files: `module/combat/gm-move.mjs` (new), `module/combat/movement-workflow.mjs`, `module/magic/stasis-workflow.mjs`. Every existing line of the move gate is unchanged.

## Testing

- `tools/verify-fixes-3721-18.mjs`: 16 checks, the catching gate run against a stand-in for Foundry's notifications.
- `tools/mutate-fixes-3721-18.mjs`: 21 mutations, every one caught.
- The battery passes (434). Two older pins re-anchored with notes: verify-block35b A11 (the stasis refusal now follows the GM's question) and verify-sudden-charge (its mover is now a player; a GM's refused Charge is asked about instead). Two pure helpers declared as exported for the harness.
- mutate-block35b, mutate-sudden-charge, mutate-fixes-3669-1 and mutate-agile-display re-run: all caught.
- Run live on 5 December 2026: see `live-testing-report-3.721.18.md`. Stasis's question and charge were repaired in 3.721.19.
