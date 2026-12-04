/**
 * A STRIKE'S RESULT RAISED A STEP (3.721.9; Echoes of Steel's Deadly Reversal,
 * seam D20). Pure; no Foundry.
 *
 *   "A normal hit is treated as Minor critical, a Minor critical as a Serious
 *    and a Serious as a Deadly. A deadly crit gains a +10 modifier."
 *
 * `criticalBoost.severityUp` (3.640.0) is not this: it steps the damage dice
 * of a critical already scored, and never the injury, which is rolled first
 * from the unboosted severity. Here the outcome itself is raised, before the
 * card, the injury and the damage read it, so all three agree.
 *
 * A MISS STAYS A MISS, and a creature immune to critical injuries keeps its
 * immunity: the raised critical carries `injuryImmune` as the first did.
 */

const ROWS = Object.freeze({
  minor: Object.freeze({ severity: "minor", diceBias: "disadvantage", bonusDice: 1 }),
  serious: Object.freeze({ severity: "serious", diceBias: "normal", bonusDice: 2 }),
  deadly: Object.freeze({ severity: "deadly", diceBias: "advantage", bonusDice: 3 })
});
const LADDER = Object.freeze(["", "minor", "serious", "deadly"]);

/**
 * @param {object} outcome an attack outcome ({ resolved, hits, critical, … })
 * @param {{steps?: number, deadlyInjuryModifier?: number, label?: string}|null} raise
 * @param {{criticalImmune?: boolean}} [facts] the target's immunity, for a hit that had no critical to carry it
 * @returns {{outcome: object, injuryModifier: number, from: string, to: string, line: string}}
 */
export function raisedStrikeOutcome(outcome, raise, { criticalImmune = false } = {}) {
  const none = { outcome, injuryModifier: 0, from: "", to: "", line: "" };
  const steps = Math.max(0, Math.trunc(Number(raise?.steps) || 0));
  if (!steps || !outcome?.resolved || !outcome.hits) return none;
  const from = String(outcome.critical?.severity ?? "").toLowerCase();
  const at = LADDER.indexOf(from);
  if (at < 0) return none;
  const label = String(raise?.label ?? "").trim() || "A special rule";
  const name = (key) => (key ? `a ${key.charAt(0).toUpperCase()}${key.slice(1)} critical` : "a hit");
  if (from === "deadly") {
    const bonus = Math.trunc(Number(raise?.deadlyInjuryModifier) || 0);
    return bonus
      ? { outcome, injuryModifier: bonus, from, to: from, line: `${label}: a Deadly critical — ${bonus > 0 ? "+" : ""}${bonus} on the injury roll.` }
      : none;
  }
  const to = LADDER[Math.min(LADDER.length - 1, at + steps)];
  const critical = { ...ROWS[to], injuryImmune: Boolean(outcome.critical ? outcome.critical.injuryImmune : criticalImmune) };
  // A glancing blow is a hit that barely landed; a critical is not one.
  return { outcome: { ...outcome, critical, glancing: false, raisedFrom: from || "hit" }, injuryModifier: 0, from, to, line: `${label}: ${name(from)} is treated as ${name(to)}.` };
}
