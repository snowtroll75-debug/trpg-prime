/**
 * A DECLARED BONUS TO THE CRITICAL INJURY ROLL YOU SCORE (3.721.14; Echoes of
 * Steel's Critical Rager, seam D42, approved by Graham on 4 December 2026).
 *
 * Critical Rager: "Whilst raging … You add a +5 bonus to all critical rolls.
 * At BAB +20 this increases to +10." Graham (Q5): the injury (d100) roll when
 * the raging Berserker scores a critical.
 *
 *   flags.trg-prime.injuryRollBonus = [
 *     { value: 5, label: "Critical Rager", requires: ["raging"] },
 *     { value: 10, label: "Critical Rager", requires: ["raging"], minBab: 20 }
 *   ]
 *
 * on a declaration carrier of the attacker. `requires` names states the core
 * knows: "raging". `minBab` is the attacker's total BAB at least that. Rows
 * sharing a label do not add: the largest that applies holds. Different
 * labels add. Pure; the caller says whether the attacker is raging and its BAB.
 */

const SYSTEM_ID = "trg-prime";
const STATES = Object.freeze(["raging"]);

/**
 * @param {Iterable<object>} carriers the attacker's applied effects and abilities
 * @param {{raging?: boolean, bab?: number}} state
 * @returns {{value: number, labels: string[]}}
 */
export function declaredInjuryRollBonus(carriers = [], { raging = false, bab = 0 } = {}) {
  const best = new Map();
  for (const carrier of carriers ?? []) {
    if (!carrier || carrier.disabled) continue;
    const raw = carrier.flags?.[SYSTEM_ID]?.injuryRollBonus;
    for (const row of Array.isArray(raw) ? raw : raw ? [raw] : []) {
      if (!row || typeof row !== "object") continue;
      const value = Math.trunc(Number(row.value) || 0);
      if (value <= 0) continue;
      const requires = (Array.isArray(row.requires) ? row.requires : []).map((r) => String(r).toLowerCase());
      if (requires.some((r) => !STATES.includes(r))) continue;
      if (requires.includes("raging") && !raging) continue;
      if (Number(row.minBab) > 0 && !(Number(bab) >= Number(row.minBab))) continue;
      const label = String(row.label ?? carrier.name ?? "Injury roll bonus").trim();
      if (!best.has(label) || best.get(label) < value) best.set(label, value);
    }
  }
  let value = 0;
  for (const v of best.values()) value += v;
  return { value, labels: [...best.keys()] };
}
