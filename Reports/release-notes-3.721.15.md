# TRG Prime 3.721.15: a thrown Strike that takes the bearer's melee benefits

4 December 2026. Branch `fix/echoes-block7-d50`, on top of 3.721.14 (`fix/echoes-block7-seams`). R-0068. Contains 3.721.14, which was built and delivered but never installed.

- **Install over 3.721.13 or 3.721.14.** No migration, no pack change.
- **Nothing changes at the table with the core alone.** No core item declares it. Echoes of Steel 0.9.1's Flying Blade uses it.
- **Companion modules:** none needs an update.

## New for sourcebooks

Asked for by Graham on 4 December 2026 ("Please do it"), for Echoes of Steel's D50.

### A thrown Strike with the bearer's melee benefits (D50)

- **Why:** Flying Blade, "Requirements You have at least 1 conviction … Any benefits that you gain for melee attacks may also be applied when using thrown weapons." Graham (Q10): "Bravo and feats that you have that effect melee attacks." A thrown Strike's conditionals were asked with the ranged mode, so every melee-scoped row missed it.
- **How:** `flags.trg-prime.thrownAsMelee = { label, requiresConviction: true }` on a declaration carrier of the attacker. On a thrown Strike (while the attacker has a Conviction point, when required), the attack roll's, the damage roll's and the declared rending's conditionals scoped to melee attacks also apply; ranged-scoped ones still do. The card names the rule. `trgPrimeStrikeResolved` carries `meleeBenefits` and `thrownAsMelee`, so a module's own melee rules may follow.
- **Limits:** an exclusion of melee (`when.not.attackModes`) is read against the Strike as thrown. The attack ability and the range penalty stay the thrown Strike's own. The core's own feats that test "melee" in code are unchanged.

## Testing

- `verify-fixes-3721-15`: 16 checks. `mutate-fixes-3721-15`: 19 mutations, all caught.
- The per-rule battery: 431 verify files pass; none fails.
- Every mutation anchor in the four changed files still matches once, but one: `mutate-ff30-block17`'s ranged-axis line, re-anchored to the new line and passing (38 caught). Also run on the changed code: `mutate-fixes-3721-14` (45), `mutate-fixes-3721-9` (65), `mutate-fixes-3721-12` (48), all caught.
- Pinned text: the version pin moved to 3.721.15 (89 tool files); `uncalled-exports.json` keeps `alsoAttackModesFor`, with its reason.
- Echoes of Steel 0.9.1's verify-block7 reads Flying Blade's declaration through this code (74 checks; mutate-block7, 114 caught).
