# TRG Prime 3.721.12: six openings for Echoes of Steel's racial feats

4 December 2026. Branch `fix/echoes-block6-seams`, on top of 3.721.11 (`fix/echoes-block5-seams-2`). R-0065.

- **Install over 3.721.11.** No migration, no pack change.
- **Not yet run in Foundry.** Built and tested by harness only; to be installed in the Test world on Graham's approval.
- **Nothing changes at the table with the core alone.** No core item declares any of the six. Echoes of Steel 0.8.0 uses them.
- **Companion modules:** none needs an update.

## New for sourcebooks

Asked for by Graham on 4 December 2026: "Yes" to Echoes of Steel's D32, D33, D34, D35 and D37, and R6-Q10 for D39. D36 (a weapon one size larger, Titan's Grip) and D38 (reactions while flat-footed, Regal Defence) are not built.

### 1. An armour check penalty reduction a feat declares (D32)

- **Why:** Armoured Grace, "reduce the armour check penalty of medium and heavy armour by 1". Iron Walker and Armour Exemplar are read by name; a module's feat had no way in.
- **How:** `flags.trg-prime.acpReduction = { amount, categories, perPiece, label }` on any declaring item or effect. `categories` names the armour tiers it touches (light, medium, heavy); `perPiece` takes it off each worn piece rather than once. It is read off the total after Iron Walker and Armour Exemplar, and never takes the penalty below 0.
- **Code:** `module/armour-check-reduction.mjs` (new); `documents/actor.mjs` `prepareArmourCheckPenalty`; `armourPieceTier` exported from `magic/class-casting.mjs`.

### 2. Two conditions on an ally aura (D33)

- **Why:** Beacon of Hope ("while you are conscious") and Harmonious Aura ("allies who can see you").
- **How:** an ally aura's `whileConscious: true` holds it only while its source is not Unconscious, Dying or Dead; `mustSee: true` gives it only to allies who are not Blinded and whose source is not Invisible. The auras are redrawn when any of those statuses comes or goes.
- **Limits:** "can see" is read from those plain statuses. Line of sight, darkness and concealment are the GM's.

### 3. A Strike that knows it is a Charge, and extra base dice (D34)

- **Why:** Minoth Horns' extra die on a Charge, doubled by Minoth Charge. The Charge flag was cleared before its Strike was rolled.
- **How:** `rollWeaponAttack({ charge })`, set by the Charge action. Weapon rules (`registerWeaponEnhancement`) are now asked `fn(weapon, actor, { charge })` and may answer `baseDice` (with a label), added to the hit's base dice. `trgPrimeStrikeResolved` carries `charge`.

### 4. Traits and a thrown range multiple from a weapon rule (D35)

- **Why:** Giant's Reach (the Reach trait) and Mighty Throw (double a thrown weapon's range increment).
- **How:** a weapon rule's answer may carry `traits` (granted for that Strike, deduplicated) and `rangeMultiplier` (the largest of the answers, never below 1; used on thrown Strikes only).
- **Limits:** the traits are the Strike's, not the token's standing reach.

### 5. A trade-off a declaration cheapens or adds (D37)

- **Why:** Imperial Grace and Noble Grace lower a Difficulty trade-off's price rather than waive it, and add an option the core does not offer.
- **How:** a waiver row may carry `dc` (the new price; the cheapest of several holds, never below 0). `flags.trg-prime.tradeoffOptions` on a character's item adds options for named actions (`declaredTradeoffOptions`). `tradeoffOptions`, `hasTradeoffs` and `resolveTradeoffs` take them.

### 6. An edge on a critical's injury roll from a module (D39)

- **Why:** Godly Bloodline, "when you inflict a critical" (Graham's ruling). Only a Harmony Edge rune could.
- **How:** a critical reaction (`registerCriticalReaction`) may answer `advantage: true`; the injury roll gains the edge as a Harmony Edge rune would give it.

## Testing

- `verify-fixes-3721-12`: 32 checks. `mutate-fixes-3721-12`: 48 mutations, all caught.
- The per-rule battery: 428 verify files pass, none fails (`verify-mutation-anchors` among them).
- Mutation files run on the changed code, all caught: 35 files, among them `mutate-block8-core` (79), `mutate-chapter6-gear-171-180` (84), `mutate-fixes-3721-10` (59), `mutate-block9b-core` (46) and `mutate-it-fixes-3668-1` (36).
- Pinned text brought up to date: `verify-block9b-core`, `verify-chapter6-gear-151-160`, `verify-chapter6-gear-171-180`, `verify-ea11-seams`, `verify-ff30-block21`, `verify-fixes-3721-10` (`armourPieceTier` is now a function), `verify-it-fixes-3668-1`, `verify-lunge-3704`, `verify-fixes-3721-11` (D2 now reads the heading, since R-0065 mentions R-0064); `mutate-block6-core`, `mutate-block8-core` (its declared-effect anchor had been stale since 3.721.11), `mutate-block9b-core`, `mutate-it-fixes-3668-1`, `mutate-chapter6-gear-171-180`, `mutate-ff30-block21`, `mutate-lunge-3704`. The version pin moved to 3.721.12.
- **Not yet run live.**
