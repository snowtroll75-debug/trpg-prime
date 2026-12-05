# TRG Prime 3.721.20 — 5 December 2026

Five openings for Echoes of Steel's archetypes (R-0073; the Block 8 audit's S1 to S6, Graham: "approve all"). Contains 3.721.19. With the core alone nothing at the table changes: each is read only from a declaration a module makes.

- **AP in a surprise round (S1, Constable).** `flags.trg-prime.surpriseRoundAP = n`: a surprised creature is not skipped in the surprise round and starts its turn there with `n` AP. A creature that is not surprised keeps the round's 2 AP. Ambush Awareness is unchanged.
- **Firing-into-melee cover waived (S2, Hurling Master).** `intoMeleeCoverWaived = { kinds: ["thrown"] }`: the +4 Standard cover is waived for the kinds of attack listed, as Precise Shot waives it by name. A weapon enhancement is now told whether the Strike is thrown, so a module can give a bonus to thrown Strikes only.
- **Improvised weapons in a weapon group (S3, Bruiser).** `improvisedAsGroup = { group: "Brawling" }`: an Improvised Attack is made as a weapon of the group, without the standard -4.
- **Entering reach, and another answer to a Stride (S4, Longarm Disciple).** `opportunityOnEnteringReach = { weaponTrait: "reach" }`: an attack of opportunity when an enemy enters the bearer's reach, with a weapon that has the trait. `opportunityAnswers = { actions: ["shoveAttack", "tripAttack"], strideOnly: true }`: the movement offer card gains "Shove instead" and "Trip instead" buttons, the reaction spent on that action at no AP.
- **Rage's fatigue multiplied (S5, Furious Rager).** `rageRules.fatigueMultiplier = 2`. Two helpers, `rageRefusal` and `beginRage`, let a module begin a rage (Reactive Rage, Invoke Mindless Rage).
- **S6 (Dervish) needed no change.** A feat that carries `classMagic.tradition` has changed its class's tradition, keeping the casting ability, since 3.680.0. The harness now checks it.

Files: `module/combat/surprise.mjs`, `documents/combat.mjs`, `combat/ranged.mjs`, `combat/attack-workflow.mjs`, `weapon-enhancements.mjs`, `goods.mjs`, `goods-workflow.mjs`, `combat/opportunity-rules.mjs`, `combat/opportunity.mjs`, `combat/movement-workflow.mjs`, `combat/rage.mjs`, `combat/rage-workflow.mjs`, `combat/action-workflow.mjs`, `module-api-workflow.mjs`.

## Limits

- S3 reaches the Improvised Attack action only; the flask of oil's throw keeps its own -4.
- S4's Shove or Trip is offered on the ordinary movement provoke only. A rule that names a weapon trait strikes with the first ready weapon that carries it.

## Testing

- `tools/verify-fixes-3721-20.mjs` (34), `tools/mutate-fixes-3721-20.mjs` (46, all caught).
- The battery: all 872 verify and mutate files on disk pass (438 verify, 434 mutate), run in parallel worktrees. The sweep's one standing gap is unchanged: `verify-ea11-seams` has no mutation file.
- The version anchors of 94 tools were moved to 3.721.20. Anchors on the changed lines were moved, each with a note: `verify-chapter6-gear-181-190` (I2), `verify-ea11-seams` (A11), `verify-fixes-3721-9` (E8), `verify-skill-tumble` (W9, W9b), and mutations in `mutate-opportunity-doors`, `mutate-skill-tumble` and `mutate-fixes-3721-12`.
- Found by the battery and repaired: `mutate-restricted-ap`'s "the sheet clamps the bonus away again" had had no anchor since 3.721.17 changed its line (R-0070). It applies again and is caught.
- `verify-opportunity-doors` B6 (the reaction is refunded in exactly one place) held the new Shove or Trip answer to the same rule: both answers share one refund.
- Not installed and not run live.
