# TRG Prime 3.721.42 — two declarations for Dreams & Shadows: a halved fall, and a bonus received from Aid

11 December 2026. Branch `fix/fall-halving-declaration` from `main` dcb3b33 (3.721.41). R-0101, R-0102. No migration. No pack, template or style change.

Dreams & Shadows (Block 1, Graham's rulings of 11 December 2026) needs two things the core could not say:

## R-0101 — a fall can be halved, before the flat reductions (seam E1)

- **The rule.** Corveth Winged Descent and Felinaris Cat's Landing: "treat the distance fallen as half its actual distance". The core could only take flat feet off (a Ren's 20 feet, 3.664.0).
- **Graham's ruling (Q2):** halve first, then take flat reductions off. That is the order the book's own example implies ("a Corveth falling 40 feet … treats the fall as a 20-foot fall").
- **Now.** A row `flags.trg-prime.fallHalving = { label, unless? }` on any declaration carrier halves the distance the falling roll is given, rounded down, before the `fallReduction` feet come off.
  - Two halving sources still halve once: each says "treat the fall as half", not "halve again".
  - `unless` lists condition ids under which the row does nothing. Winged Descent can't be used while Immobilised, unconscious or otherwise unable to spread its wings.
  - The card names what halved the fall beside what shortened it.
- **Files:** `module/focus-declarations.mjs` (`declaredFallHalving`, `fallDistanceTreated`, both pure), `module/combat/falling-workflow.mjs`; `tools/verify-focus-declarations.mjs` (I4 and I5 rewritten, I7–I12 new: 58 checks).

## R-0102 — the recipient of Aid can declare a boost (seam E3)

- **The rule.** The Fruga heritage: "when another creature successfully uses Aid to assist one of your skill checks, increase the circumstance bonus you receive from that Aid by 1. This increase does not stack if multiple creatures Aid the same check."
- **The gap.** The core only boosted the **aider**'s grant (`aidBoost`, Practical Counsel, 3.625.0). Nothing read the recipient.
- **Now.** `flags.trg-prime.aidReceivedBoost = { label, value }` on the recipient's effects.
  - When an Aid is a Success or better ("successfully", read as Practical Counsel reads it), each recipient's pending modifier is that recipient's own grant, raised by its boost.
  - A Partial, a fumble's penalty, or a recipient with no boost receive the grant unchanged. The largest boost wins.
  - "Does not stack" needs nothing more: every Aid is a circumstance bonus to the same check, and circumstance bonuses already take the highest.
  - Uncapped: the Fruga prints no maximum.
- **Files:** `module/skill-aid.mjs` (`aidReceivedBoost`, `grantForRecipient`, both pure), `module/skills.mjs`; `tools/verify-feat-hooks-3625.mjs` (E1–E5 new: 22 checks).

## Not needed after all: a racial Hit Points register

Graham approved `registerRacialHP` for the Korth's "+2 per level racial modifier to HP" (Q4). The core already has it: `registerPPGrant(name, { perLevel, stat: "hp", types: ["heritage"] })` (3.682.0), whose rows accept heritages as the racial PP rows do. Dreams & Shadows uses that, and no new code was written. Echoes of Steel's Mithgarim could move onto it too, out of its own script; that is left for Graham to decide.

## Testing

- `verify-focus-declarations` 58 and `verify-feat-hooks-3625` 22: all pass.
- The full battery (`npm run verify`): see `TRG_PRIME_REPAIR_LOG.md` R-0101.

## Corrected after the live test (11 December 2026, before publication)

- **The Aid card names each recipient's own bonus.** It had printed the shared grant ("+4 circumstance waiting for the Fruga") while the Fruga held +5. Now: "+4 circumstance waiting for X (+5: +1 Fruga)". `aidDeliveryLine` in `module/skill-aid.mjs`.
- **Harness files re-anchored** that still described the code before this release: `verify-skill-aid` D1/D8/D9, `mutate-skill-aid`, `mutate-feat-hooks-3625`, `mutate-focus-declarations`. Three new mutations.
- **Seen live in the Test world:** both halvings and the Immobilised exception; the Fruga's +5 from a Heroic Aid.

## R-0103 — a dropped race applies its grants (found in the same live test)

- **Was:** a race, heritage, class or feat dropped from a compendium onto a character applied none of its grants until someone pressed its Apply Grants button. Foundry V14 marks such a drop `keepId`, and the grant hook took that for a compendium import. The core's own Halfling showed it as well as every Dreams & Shadows race.
- **Now:** the core's sheet drop says it is one, and the grant hook (and Deep Focus's top-up) stand down only for a real import or copy.
- **Files:** `module/creation-origin.mjs` (new), `module/item-add-workflow.mjs`, `module/grant-autorun.mjs`, `module/focus-extra-workflow.mjs`.

