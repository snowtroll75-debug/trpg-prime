# TRG Prime 3.721.5: a sourcebook can add basic actions

30 November 2026. Branch `fix/module-basic-actions`, on top of 3.721.4 (`fix/release-change-grip`).

- **Install over 3.721.4.** No migration.
- **Nothing changes at the table with the core alone.** These are three openings for sourcebooks. Echoes of Steel 0.3.0 will use all three.
- **Companion modules:** none needs an update.

## New for sourcebooks

Asked for by Graham on 30 November 2026, for Echoes of Steel.

### 1. `registerBasicActions`

- **Why:** a module could add a skill action and nothing else. Change Grip, Defensive Stance, Offensive Stance and Dirty Trick belong to no skill.
- **What it takes:** a key, a name, a cost and a check type.
  - `"none"`: the card is posted and the cost charged; the module is then told through `trgPrimeActionResolved`, with no degree and `noCheck: true`.
  - `"attack"`: an Attack check, with `against` naming what it is rolled against (`"reflexDC"`, `"attackDC"` and the rest of the core's list).
- **Where they show:** on every actor's Basic Actions grid, after the core's own. Ready can ready them.
- **Keys:** a key the core, a skill action or an earlier module already has is refused and reported. The core's own table is untouched.

### 2. A listener can set what an attempt costs

- **Why:** Change Grip is "a free action the first time you do it each round. Subsequent changes of grip cost 1 AP".
- **How:** `trgPrimeActionAttempt` now hands its listeners an object they can set `apCost` on. That cost is charged and printed for that attempt only. Returning `false` still refuses the attempt.

### 3. The chosen ladder option reaches `trgPrimeActionResolved`

- **Why:** Echoes of Steel's Tactics offers "how many allies" before the roll and had to read the answer back off the chat card.
- **How:** the hook carries `timeOption` (`key`, `label`, `modifier`, `apCost`), or null. It is kept on a card the GM resolves later.

## Testing

- `verify-fixes-3721-5`: 37 checks. `mutate-fixes-3721-5`: 44 mutations, all caught.
- 421 per-rule verify files passed. Three older ones pinned the exact text of the two hook lines and were brought up to the new text (`verify-automation-pass`, `verify-ea-block5d-core`, `verify-haunt-perils`); their own mutation files still catch everything.
- Seven mutation files passed: the three above, 3.721.3 to 3.721.5, and the release links.
- **Not run:** `verify-checks-read-source` (it runs past its time limit), `verify-checks-can-fail`, the other mutation files, and the companion modules' own suites.
- **Not tested live.** Not installed anywhere.

## Files

- New: `tools/verify-fixes-3721-5.mjs`, `tools/mutate-fixes-3721-5.mjs`.
- Changed: `module/data/basic-actions.mjs`, `module/module-api.mjs`, `module/module-api-workflow.mjs`, `module/sheets/actor-sheet.mjs`, `module/combat/action-workflow.mjs`, `system.json`, `package.json`, three older verify files, and the version strings in the older harness files.
