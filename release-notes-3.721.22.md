# TRG Prime 3.721.22 — 6 December 2026

Four openings for Echoes of Steel's archetype feats (Block 8b), approved by Graham on 6 December 2026 ("Approve all"; R-0075). Contains 3.721.21. With the core alone nothing at the table changes: each is read only from what a module declares.

| # | Opening | Declared as |
|---|---|---|
| T1 | A thrown weapon that returns without the Returning rune | `flags.trg-prime.thrownReturns = { firstIncrementOnly, label }` on an effect or active ability. The weapon is not spent; the card says which rule returned it |
| T2 | Thrown or ranged Strikes that provoke nothing | `flags.trg-prime.strikesProvokeNothing = { kinds: ["thrown" \| "missile" \| "ranged"], label }` |
| T6 | A critical read higher, and a Strike's damage voided, once the critical is known | `registerCriticalReaction(key, { known })`: `known(ctx)` answers `{ raise, voidDamage, line, label }` before the injury roll and the damage |
| T7 | A bonus or penalty that applies only to a reaction's check | A conditional's `when.reaction: true` (or `false`). The attack's context carries `reaction` for an attack of opportunity and for a reaction feat's Strike |

## Approved, and needing no change

Three of the seven openings Graham approved turned out to be there already:

- **T3, an attack of opportunity with a held thrown weapon.** The core already lets any held weapon that is not a missile weapon make it.
- **T4, Double Slice with thrown weapons.** `helpers.runStrikeSeries` already runs two Strikes at one multiple attack penalty; the module's own action uses it.
- **T5, Feint at range.** The core does not measure Feint's range (it is not among the actions whose reach is checked), so there is nothing to open.

Files: `dice/check.mjs`, `combat/thrown-weapons.mjs`, `combat/ranged.mjs`, `combat/critical-raise.mjs`, `combat/attack-workflow.mjs`, `reactions/reactions-workflow.mjs`, `module-api.mjs`, `conditionals.mjs`.

## Testing

- TESTING-RECORD
- Not installed and not run live.
