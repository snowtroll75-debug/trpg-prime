# TRG Prime 3.721.43 — Empower Spell and Intensified Spell as Graham ruled them

11 December 2026. Branch `fix/metamagic-empower-intensify` from `main` 17e7c1a0 (3.721.42). R-0104. No migration. No pack, template or style change.

## The ruling (Graham, 11 December 2026)

"Base damage is usually a single die … the base damage is what is applied to critical and metamagic." Fireball prints Base Damage 1d6 and deals 6d6. A Minor critical deals 7d6, a Serious 8d6 and a Deadly 9d6.

- **Empower Spell:** "If the spell has no damage warping option, Empower spell may be used to add an additional die of base damage per +1 PP. So a Fireball cast at 8 PP using Empower, would inflict 8d6."
- **Intensified Spell:** the base damage grows by one die per +4 PP, bought as often as Empower is. The critical multiplies the grown base: once intensified, Fireball's critical tiers add 2d6, 4d6 and 6d6 ("option b").

## R-0104 — what changed

- **Empower Spell**
  - **Was:** offered once (+1 PP). It was offered on every spell with a base damage, including spells that print a damage warp.
  - **Now:** +1 PP per base die, bought as many times as the cast's PP cap allows. The dialog takes up to 20.
  - It is **not offered** on a spell that has a damage warping option: a warp that adds damage dice to the roll or to a ladder's rungs, or a printed warp that raises the damage. 31 of the 106 spells with a base damage have one; Fireball does not.
  - Each Empower adds the base as Intensified left it.
- **Intensified Spell**
  - **Was:** offered once (+4 PP). It added one die to the damage roll on every cast, and nothing to a critical.
  - **Now:** +4 PP per die, bought as Empower is. It adds nothing to the printed damage.
  - The cast's base damage grows by a die for each purchase (1d6 → 2d6). A spell attack's critical and a basic save's critical then multiply that grown base.
- **For modules:** the cast's warp mods carry `baseDiceBonus`, the Intensified dice. `trgPrimeSpellSettled` hands it on as `warpMods.baseDiceBonus`, so a module rolling a spell's later damage can grow its base the same way (`effectiveBaseDamage` in `module/magic/metamagic.mjs`).

**Files:**
- `module/magic/metamagic.mjs`: `effectiveBaseDamage`, `hasDamageWarp`, `METAMAGIC_DIE_MAX`; the two options and their aggregation.
- `module/magic/cast-workflow.mjs`: `criticalBase`; `warpMods.baseDiceBonus`.
- `tools/verify-fixes-3721-43.mjs` (new).
- `tools/mutate-fixes-3721-43.mjs` (new).
- **Re-pinned:**
  - `verify-chapter9-241-250` P3 and R11;
  - `verify-basic-save` E1;
  - `verify-spell-metamagic-rulings` R4i, label only;
  - their mutations.
