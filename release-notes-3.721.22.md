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

- `verify-fixes-3721-22` 24 checks; `mutate-fixes-3721-22` 40 mutations, all caught.
- All 440 verify files pass. Six pins were met by the change: five re-anchored, each with a note (`verify-block4-core` H3, `verify-double-slice-3668-2` A4, `verify-ff30-block19` S1, `verify-ff30-block22` S3, `verify-fixes-3721-14` B6: the damage step now also stands aside for `damageVoided`); the sixth (`verify-fixes-3721-15` C2) stands unchanged, the new line having been moved below the one it pins.
- The 212 mutation files that name a changed file were run, in worktrees. Seven anchors were met: five re-anchored with notes (`mutate-block4-core`, `mutate-ff30-block19`, `mutate-fixes-3721-14`, `mutate-ea-block3b-core`, two in `mutate-fixes-3721-20`), and two (`mutate-block7-core`, `mutate-fixes-3721-9`) kept as they were by rewording the new block so that it no longer repeats their lines. After that change the 176 verify files that read the attack workflow or the check, and the 128 mutation files that name the attack workflow (with `mutate-fixes-3685-3b`), were run again: all pass.
- **Run live on 6 December 2026** in the Test world with Echoes of Steel 0.12.0 and 0.12.1, as GM and (one case) as a player: T1 (a Dart returned within its first increment and was spent beyond it), T2 (no provoke card for a thrown Strike in Mobile Thrower), T6 (a Minor critical read as Serious with no damage; two raises to Deadly), T7 (the box offered on a reaction's Strike only). No defect found in the core. One question for Graham: a creature's Flourish record is cleared as its own turn starts, so a Flourish reaction on another creature's turn is refused after a Flourish on its own.
