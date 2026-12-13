/**
 * PAYING FOR A TICKED ROW (3.721.50, D9). A conditional that declares
 * `cost: { pp }` is paid when it is taken, before the dice; one the
 * character could not afford was not applied, and is said.
 *
 * Shared by the check dialog and the small pre-roll prompt, the two places a
 * row is ticked by a person (a paid row is never automatic).
 */

/** The Power Points a character has to spend. */
export function ppAvailable(actor) {
  return Math.max(0, Math.trunc(Number(actor?.system?.resources?.pp?.value ?? 0)) || 0);
}

/** Pay what `applyConditionalSelections` took, and say what it could not. */
export async function payConditionalCosts(actor, taken) {
  const paid = Math.max(0, Math.trunc(Number(taken?.paid ?? 0)) || 0);
  if (paid > 0 && actor?.update) {
    await actor.update({ "system.resources.pp.value": Math.max(0, ppAvailable(actor) - paid) });
  }
  for (const { label, pp } of taken?.refused ?? []) {
    globalThis.ui?.notifications?.warn?.(`${label || "A paid option"} needs ${pp} PP, which you do not have: not applied.`);
  }
  return paid;
}
