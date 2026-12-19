# TRG Prime 3.721.19 — 5 December 2026

Found in the live test of 3.721.18 (R-0072). Contains 3.721.18.

- **Stasis asks the GM.** The GM's drag of a creature in stasis warned instead of asking "Move anyway?": the move's method was read from `options.movement`, and Foundry V14 resolves it into `options._movement`. Now read there first.
- **A refused move of a creature in stasis costs nothing.** Stasis refused the move in `preUpdateToken`, after the move hook had already charged the Stride, so the creature lost the AP for a move that never happened (a player's drag too; older than 3.721.18). The move hook now refuses a creature in stasis before anything is charged, and asks the GM as it does for any rule. Stasis's own refusal stays as a backstop.

Files: `module/combat/gm-move.mjs`, `module/combat/movement-workflow.mjs`.

## Testing

- `tools/verify-fixes-3721-19.mjs` (8), `tools/mutate-fixes-3721-19.mjs` (8, all caught).
- The battery passes (435).
- Live, 5 December 2026: every GM case of 3.721.18 and stasis asked and answered as built; a player still refused, uncharged. See `live-testing-report-3.721.18.md`.
