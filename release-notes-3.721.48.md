# TRG Prime 3.721.48 — the Explorer's and the Vexblade's seams

12 December 2026. Branch `fix/danger-sense-seams` from `main` (3.721.47). R-0109. No migration, no pack change. Nothing changes at a table without a module that declares one of these.

Asked for by Dreams & Shadows Block 3 (the Explorer and the Vexblade); Graham's rulings of 12 December 2026.

- **`flags.trg-prime.surpriseRoundBonusAP = { value, label, notAttack }`** (seam D5, Danger Sense): bonus AP for the surprise round, added to what the round gives. A creature surprised in that round is not skipped and acts with the bonus alone. With `notAttack: true` the point is restricted: it pays for no Strike and no action with the Attack trait, and the sheet says so. A creature that regains no AP (Unconscious, emptied by Stunned) gains none.
- **A restricted point kind, `nonattack`:** any action that is not a Strike and whose traits do not include Attack. The Attack trait is read where the spend passes the action's traits (the basic and skill actions do).
- **A Strike refuses points that cannot buy it** (found in the live test, 13 December 2026). A Strike has no AP gate of its own, so with Danger Sense's point as the whole pool, a Strike spent it. Now, when every point left is one that may not pay for a Strike, the Strike asks the standard "Not Enough AP" question (with the GM override) before anything is spent. A Strike with an empty pool behaves as before.
- **`registerItemReleasePath(key, path)`** (seam E2, Artifact Expert): as `registerReleasePath`, but asked for every release from an item (wand, staff, rod and scroll), with `actor` and `chargedKind` in its context. A scroll's own paths are still asked for a scroll only.
- **`flags.trg-prime.flatFootedAfterStride = { feet, label }`** (seam E3, Mobile Strike): the target is treated as Flat-Footed against the first melee Strike of a turn in which the attacker has Stridden at least `feet`. Stride only (Graham's Q2): a Step, a Crawl or a Charge does not count. The turn's first melee Strike uses it up whether or not it applied.
- **A flat damage rider:** `strikeDamageRider` may declare `flat: n` or `flatFrom: "dexterity+classBonus"` in place of dice, with `precision: true` (none against a creature immune to precision damage, half against one that resists it) and `targetFlatFooted: true` (only against a Flat-Footed creature, by any cause). `oncePerRound` works as it does for dice.
- **`trgPrimeStrikeResolved`** carries `targetFlatFooted`. New helper for modules: none; `movementThisTurn` already existed.

## Verification

`verify-fixes-3721-48` and `mutate-fixes-3721-48`; the full battery; the module regression. Re-pinned where the lines moved: `verify-chapter6-gear-181-190` I2, `verify-fixes-3721-20` A6, `verify-damage-riders` C1/C3/C4, `verify-ea-block1-core` C6, and the matching mutation anchors.
