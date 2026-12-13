/**
 * A SPELL BONUS SIZED BY THE CASTER'S ABILITY SCORE (3.721.50, D13).
 *
 * Pure; no Foundry.
 *
 * Dreams & Shadows' Precognition: "add your Charisma ability score x5 to
 * your Initiative value". A bonus row's `value` is a number fixed in the
 * pack; this one is known only at the cast, from the caster's sheet. So a
 * row may declare `valueFrom: { ability, times }` and the applier reads the
 * caster's total for that ability, multiplied, in place of `value`.
 *
 * A ROW WITHOUT `valueFrom` IS UNTOUCHED: every existing spell keeps its
 * printed number. An unknown ability is refused (null), never read as 0,
 * so a misspelt row says so instead of granting nothing in silence.
 */

const ABILITIES = new Set(["strength", "dexterity", "constitution", "intelligence", "wisdom", "charisma"]);

/**
 * The declared scaling on a bonus row, or null when it has none.
 * @param {object} effect the authored effect row
 * @returns {{ability: string, times: number}|null}
 */
export function bonusScaling(effect) {
  const raw = effect?.valueFrom;
  if (!raw || typeof raw !== "object") return null;
  const ability = String(raw.ability ?? "").trim().toLowerCase();
  if (!ABILITIES.has(ability)) return null;
  const times = Number(raw.times ?? 1);
  return { ability, times: Number.isFinite(times) && times !== 0 ? Math.trunc(times) : 1 };
}

/**
 * The value a scaled row grants this caster: the ability's total × times.
 * Returns the row's own `value` when the row is not scaled.
 * @param {object} effect the authored effect row
 * @param {object} attributes the caster's `system.attributes`
 * @returns {number}
 */
export function scaledBonusValue(effect, attributes = {}) {
  const scaling = bonusScaling(effect);
  if (!scaling) return Number(effect?.value) || 0;
  const total = Math.trunc(Number(attributes?.[scaling.ability]?.total ?? 0) || 0);
  return total * scaling.times;
}
