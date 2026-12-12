/**
 * REGISTERED CHECK MODIFIERS (3.721.47; Dreams & Shadows Block 2b, seam E1).
 *
 * A module adds a modifier to a check from what it knows and the core does
 * not: where the roller stands, what the action is. Dreams & Shadows' Quiet
 * Room: "-2-circumstance penalty to Concentrate and Mental actions" for a
 * creature within its 20-foot radius.
 *
 * `fn({ actor, type, subject, traits, label })` returns a modifier, a list of
 * them, or nothing. `traits` are the traits of the ROLLER's action (a skill
 * action's, a spell attack's spell), never of what provoked a save. Each
 * returned modifier needs a label and a number; its type defaults to
 * "circumstance". A modifier that throws is skipped, with a warning.
 */

/** Plain modifiers from what each registered function returned, marked with its key. */
export function normaliseModuleModifiers(key, returned) {
  const list = Array.isArray(returned) ? returned : returned ? [returned] : [];
  return list
    .filter((m) => m && String(m.label ?? "").trim() && Number.isFinite(Number(m.value)) && Number(m.value) !== 0)
    .map((m) => ({ label: String(m.label), value: Math.trunc(Number(m.value)), type: String(m.type ?? "circumstance"), moduleModifier: key }));
}

/** Every registered modifier for this check. */
export async function checkModifiersFor(ctx, registered = null) {
  let entries = registered;
  if (!entries) {
    const { registeredCheckModifiers } = await import("../module-api.mjs");
    entries = registeredCheckModifiers();
  }
  const out = [];
  for (const [key, fn] of entries) {
    try {
      out.push(...normaliseModuleModifiers(key, await fn(ctx)));
    } catch (err) {
      console.warn(`TRG Prime | the check modifier "${key}" failed`, err);
    }
  }
  return out;
}
