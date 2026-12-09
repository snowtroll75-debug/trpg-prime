# TRG Prime 3.721.33 — a push answered; what a held change does

9 December 2026. Two openings for Echoes of Steel Block 13 (the remaining general feats), approved by Graham on 9 December 2026 ("Approve them", seams C1 and C2 of the Block 13 audit). Contains 3.721.32. Built on branch `fix/echoes-block13-seams`; merged to `main` and published as v3.721.33 on 9 December 2026 (Graham: "Ok please merge push and publish").

## R-0089 — a push a check made may be negated; an attempt says what a held change does

**C2, Brace Against.** Echoes of Steel prints a Reaction: "An opponent attempts to Shove you … You can make a Weightlifting (Athletics) check. If your result exceeds the attacker's check result, you negate the attempt to move you." A Shove is resolved against the defender's Fortitude DC, the defender rolls nothing, and the push is a button on the card that anyone may press. Nothing asked the creature pushed.

**Now:** `registerForcedMoveReaction(key, react)`. Before a push made by a check moves its target, each registered reaction is asked with the two creatures, the attacker's check total, the feet and the action. The first that answers `{ negate: true }` stops it: nothing moves, the card's buttons read as used, and a line says who stopped it. The Shove card stores the check's total for this, and a Shove resolved at another check's total (`forceMoveAway`) passes its own.

**C1, Quick Sheath.** "Quickly sheath a weapon as a free action once per round." Since 3.702.0, putting a weapon away from the sheet in combat is an Interact (1 AP). A module could already set an attempt's cost in `trgPrimeActionAttempt` (3.721.5), but could not tell a sheathe from any other Interact.

**Now:** the attempt carries `heldChange`, `{ item, equip }`, when it comes from the sheet's equip box, and null otherwise.

**Not changed:** a push no check made (a spell's, a critical's) is never asked. With no module registered, a push is exactly as before. The attempt's other fields, and how a cost a handler sets is charged.

**Files:** `module/module-api.mjs`, `module/module-api-workflow.mjs`, `module/combat/forced-movement-workflow.mjs`, `module/combat/basic-action-at-total-workflow.mjs`, `module/combat/action-workflow.mjs`; `tools/verify-fixes-3721-33.mjs`, `tools/mutate-fixes-3721-33.mjs`.

## Testing

- verify-fixes-3721-33: 18 checks, all pass. mutate-fixes-3721-33: 21 mutations, all caught.
- The battery of every verify and mutation file that reads a changed module or pins the version (337 files), run on this branch: all pass, after the older pins were moved (the version arrays, the attempt line's two pins in verify-automation-pass and verify-fixes-3721-5, and two exports declared in uncalled-exports.json). `mutate-fixes-3685-3b` was stopped unfinished: one of its mutations stalls a write on purpose and the run waits on it, as in earlier sittings; its verify passes, and it mutates no file this release touches.
- Echoes of Steel 0.20.0's harness (verify-block13 72 checks, mutate-block13 143 mutations, and Blocks 1 to 12b) passes on this version.
- **Live, in the Test world, 9 December 2026** (installed: system.json, package.json and the five changed modules), with Echoes of Steel 0.20.0. A Shove's card kept its total (24); pressing Push asked the pushed creature (Brace Against), whose Weightlifting 27 negated it: nothing moved, the card said so, and its reaction was spent. Putting a weapon away from the sheet in combat reached the module as a held change, and Quick Sheath made the Interact 0 AP. Combat Acrobat set Stand's cost to 0 through the same attempt.
