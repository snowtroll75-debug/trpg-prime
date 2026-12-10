# TRG Prime 3.721.34 — Healing Channel asked at the Medicine check

10 December 2026. A fix from Graham's table, 9 December 2026: "Healing channel is not applying the bonus to the medicine check correctly and not deducting the PP." Contains 3.721.33. Built on branch `fix/healing-channel-at-check`.

## R-0090 — Healing Channel's Medicine half, asked at the check

**The feat.** "When using the Medicine skill to heal the injuries of a target, you may expend PP to grant yourself a bonus to the check. You may expend an amount of PP equal to half your caster level (round up) to a maximum of 5 PP. Each PP grants you a +1-class bonus to the medicine check."

**Was.** The only way to spend the PP was the feat's own Use button on the sheet. It spent the PP and queued the bonus as a row in the next roll dialog. That row was unticked, and it was offered on every roll. A cleric who went straight to Treat Wounds was never asked, so no PP was spent and no bonus applied. A cleric who pressed the button and did not tick the row paid the PP and got no bonus. (Reproduced in the Test world before the fix: the row was offered unticked on Treat Wounds. Ticked, its +3 did reach the total, and class bonuses stack, so the arithmetic was never wrong; the flow was.)

**Now.**
- **Treat Wounds and Treat Injury ask.** When a character with Healing Channel rolls either with Medicine, a prompt asks how many PP to spend: None, or 1 up to the most allowed. The most is half the caster level rounded up, at most 5, and never more than the pool holds.
  - The prompt comes after every prompt that can still call the action back. Cancel calls the action back.
  - The bonus (+1 class per PP) goes into the roll.
  - The PP is spent when the action is committed, after its AP is paid, so an abandoned action costs nothing. A card says what was spent.
- **The Use button still works, and its row now arrives ticked**, offered only on Treat Wounds and Treat Injury. While that row waits, the check does not ask again.
- **Not asked** on a roll resumed with preset dice, or with the dialogs skipped (Shift). A row the button queued is still applied there, as a ticked row always is.

**Readings, for Graham to confirm:**
- "Heal the injuries of a target" is the two Medicine actions with the Healing trait: Treat Wounds and Treat Injury. First Aid only slows bleeding and has no Healing trait. Treat Disease and Treat Toxin cure an affliction.
- A Treat Wounds rolled with Survival (Natural Medicine) is not "using the Medicine skill", so it is not offered.
- The spend is capped at the PP in the pool. "You may expend PP" is read as spending what you have, so going below zero into Soul Drain is not offered.

**Not changed:** the Cure half (d10s, +10 for ranged). How any other pending row is offered.

**Files:** `module/magic/healing-channel.mjs`, `module/combat/action-workflow.mjs`, `module/feats-workflow.mjs`; `tools/verify-fixes-3721-34.mjs`, `tools/mutate-fixes-3721-34.mjs`.

## Found in the live test, and fixed

The roll dialog spends a ticked row when it is submitted. So the check looked for the Use button's row after the dialog, found none, and asked for the PP a second time. It now reads the queue before the dialog opens.

## Testing

- verify-fixes-3721-34: 30 checks. mutate-fixes-3721-34: 28 mutations, all caught.
- The battery of the 448 files that read a changed module or pin the version: all pass (`mutate-fixes-3685-3b` left out, as before). After the queue fix, the 224 files that read `action-workflow.mjs` were run again.
- **Live, in the Test world, 10 December 2026:**
  - Treat Wounds asked and spent 4 PP for +4 class.
  - Cancel at the prompt cost nothing.
  - The Use button's row arrived ticked, and the check did not ask again.
  - Treat Injury asked. First Aid did not.
