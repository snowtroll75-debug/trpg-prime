# TRG Prime 3.721.47 — module check modifiers

12 December 2026. Branch `fix/check-modifier-seam` from `main` (3.721.46). R-0108. No migration, no pack change.

- **`registerCheckModifier(key, fn)`** (seam E1, for Dreams & Shadows Block 2b): a module adds modifiers to a check from what only it knows, for example where the roller stands. Every non-flat check asks before its dice, and a reroll replaces the module's modifier rather than adding it twice. Nothing changes at a table without a module that registers one.
- **`actionTraits`** on a check: the traits of the roller's own action (a skill action's; now the spell's on every casting check). The existing `traits` (what provoked a save) is unchanged, so no trait-scoped bonus moves.

## Verification

`verify-fixes-3721-47` and `mutate-fixes-3721-47`; the full battery; the module regression.
