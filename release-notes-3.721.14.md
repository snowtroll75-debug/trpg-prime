# TRG Prime 3.721.14: nine openings for Echoes of Steel's class feats

4 December 2026. Branch `fix/echoes-block7-seams`, on top of 3.721.13 (`fix/echoes-block6-seams-2`). R-0067.

- **Install over 3.721.13.** No migration, no pack change.
- **Not yet run in Foundry.** Harness only, until Graham approves the install.
- **Nothing changes at the table with the core alone.** No core item declares any of these. Echoes of Steel 0.9.0 uses them.
- **Companion modules:** none needs an update. A module that answers a critical reaction's `after` now has every answer asked (before, the first lowering ended the asking); a lowering still holds once.

## New for sourcebooks

Asked for by Graham on 4 December 2026 ("All of them please"), for Echoes of Steel's D40 to D45 and D47 to D49. D46 was withdrawn in the audit.

### 1. More than one Conviction point a round (D40)

- **Why:** Tactical Fortune, "You may use an additional conviction point each round."
- **How:** `flags.trg-prime.convictionPerRound = { extra, label }` on a declaration carrier. Extras add, one per label. The spend record now counts the round's points (`{ combatId, round, count }`); a record from before reads as one.

### 2. An attack of opportunity on any move in reach (D41)

- **Why:** Hold the Line, "A creature within your reach attempts any action with the Movement trait (including those that normally do not provoke reactions) … If your attack hits, instead of inflicting damage, the target's movement is reduced by half." Hampering Strike (a critical deals damage) and Anchor the Advance (every hit does).
- **How:** `flags.trg-prime.opportunityOnMovement = { label, damageMode }` on an applied effect. Every permitted move a foe begins within the bearer's reach is offered, on a card naming the rule. `damageMode` "none", "critical" or "normal"; the most generous declared holds. A withheld hit deals no damage and no injury, and says so. `trgPrimeStrikeResolved` carries `opportunityRule` and `damageWithheld`; the halved movement is the module's.
- **Limits:** read from token moves on the mover's turn. A Movement action that moves no token is the GM's.

### 3. A bonus to the injury roll (D42)

- **Why:** Critical Rager, "+5 bonus to all critical rolls. At BAB +20 this increases to +10", while raging (Graham, Q5: the injury roll of a critical the Berserker scores).
- **How:** `flags.trg-prime.injuryRollBonus = [{ value, label, requires: ["raging"], minBab }]` on the attacker's carriers. One label's largest row holds; labels add.

### 4. A critical reaction's bleed and reroll (D43, D44)

- **Why:** Arterial Wound (a Conviction point raises the bleed by 1, 2 or 3) and Furious Resilience (Graham, Q7: "force an opponent to reroll an injury roll against you").
- **How:** a critical reaction's `after` answer may carry `bleedBonus: n` or `reroll: true`. The reroll is made before any lowering, with the same severity and edge; the second stands.

### 5. The rage's rules (D45)

- **Why:** Raging Will (end the rage at once; Revoke Rage cheaper) and Raging Recovery (fatigue 10 minutes, 1 for a Berserker).
- **How:** `flags.trg-prime.rageRules = { revokeApReduction, fatigueSeconds, label }`. The reduction applies only when the rage ends, never below 0; the shortest fatigue declared replaces the hour. Helpers `isRaging(actor)` and `endRage(actor, { fatigue })`.

### 6. The environment (D47)

- **Why:** Primal Endurance, "resistance against environmental damage … reduce the DC of exhaustion checks by 2."
- **How:** `flags.trg-prime.environmentalResistance = { label }` halves Chapter 12's environmental damage (rounded down); `flags.trg-prime.exhaustionDC = { value, label }` moves the Exhaustion check's DC.

### 7. Thrown weapons (D48, D49)

- **Why:** Distance Thrower (−2 a range increment, not −4) and Finesse Thrower (Dexterity to a thrown weapon's damage).
- **How:** a weapon rule's answer may carry `thrownRangePenalty` (−4 to 0; the gentlest holds) and `thrownDamageAbility: "dexterity"` (used only when it beats the Strength it replaces; Rage and Weakened then leave it).

## Testing

- `verify-fixes-3721-14`: 27 checks. `mutate-fixes-3721-14`: 45 mutations, all caught.
- The per-rule battery: 430 verify files pass after the pinned text below; none fails.
- 61 mutation files on the changed code were run. 58 caught every mutation first time. Two had an anchor that no longer matched, and pass after re-anchoring: `mutate-opportunity-doors` (the movement-provoke line now names the declared rule, D41) and `mutate-skill-tumble` (stale since 3.721.9, when D25 split the line). One was not run: `mutate-fixes-3685-3b`, about 55 minutes, as in earlier releases (it passed on 3.706.1); stopped after half an hour and its test tree restored.
- Files run: `mutate-agile-display`, `mutate-block38-environment`, `mutate-block38-rewards`, `mutate-block39-conditions`, `mutate-block39-traits`, `mutate-block4-core`, `mutate-block5-core`, `mutate-block6-core`, `mutate-chapter10-321-330`, `mutate-chapter10-321-330b`, `mutate-chapter2`, `mutate-chapter6-gear-161-170`, `mutate-chapter7-combat-191-200`, `mutate-core-sweep-3718`, `mutate-defence-vocabulary`, `mutate-drive-3622`, `mutate-ea-block10-core`, `mutate-ea-block3b-core`, `mutate-ea-block5a-core`, `mutate-ea-block5b-core`, `mutate-ea-block6b-core`, `mutate-ea-block6c-core`, `mutate-ea-block6d-core`, `mutate-ea-block7-core`, `mutate-ff30-block17` to `-block21`, `mutate-ff30-block2`, `mutate-ff30-codex`, `mutate-fixes-3669-1`, `mutate-fixes-3670-1`, `mutate-fixes-3696-0`, `mutate-fixes-3720-0`, `mutate-fixes-3720-1`, `mutate-fixes-3721-9`, `mutate-fixes-3721-12`, `mutate-fixes-3721-14`, `mutate-forced-movement`, `mutate-general-feats-131-140`, `mutate-held-conditions`, `mutate-heritage-derives`, `mutate-improved-reposition`, `mutate-live-rulings-3706`, `mutate-movement-trait-3700`, `mutate-opportunity-doors`, `mutate-opportunity-reach`, `mutate-rage`, `mutate-recurring-vocabulary`, `mutate-rest-single-check`, `mutate-restricted-ap`, `mutate-riding-reflexes-batch`, `mutate-session-decisions-1015`, `mutate-session-faults-1014`, `mutate-session-fixes-0829`, `mutate-skill-tumble`, `mutate-stance-declarations`, `mutate-sudden-charge`, `mutate-teleport-movement`.
- Pinned text brought up to date (no rule changed): the mutation anchors in `mutate-block38-environment`, `-block39-conditions`, `-block4-core`, `-ff30-block19`, `-block6-core`, `-opportunity-doors`, `-skill-tumble`; the verify windows in `verify-block2-core`, `-block38-environment`, `-block38-rewards`, `-block39-conditions`, `-block4-core`, `-block6-core`, `-chapter10-321-330c`, `-double-slice-3668-2`, `-ea-block6d-core`, `-ea11-seams`, `-ff30-block19`, `-ff30-block22`, `-riding-reflexes-batch`; `uncalled-exports.json` (three exports kept, with reasons). The version pin moved to 3.721.14.
- Echoes of Steel 0.9.0's own harness reads these declarations through this code (verify-block7, 72 checks; mutate-block7, 108 mutations).
