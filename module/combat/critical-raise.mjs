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

/**
 * WHAT THE ANSWERS TO A KNOWN CRITICAL COME TO (3.721.22, T6). Each answer is
 * `{ raise, voidDamage, line, label }` or null. Raises add; a Deadly critical
 * is not raised, and nothing is raised past Deadly; any `voidDamage` holds.
 * Pure.
 * @param {Array<object|null>} answers
 * @param {string} severity the critical as rolled: "minor" | "serious" | "deadly"
 * @returns {{steps: number, to: string, voidDamage: boolean, label: string, lines: string[]}}
 */
export function criticalKnownVerdict(answers = [], severity = "") {
  const from = String(severity ?? "").trim().toLowerCase();
  const at = LADDER.indexOf(from);
  let asked = 0;
  let voidDamage = false;
  // THE INJURY READ AT A SET RESULT (3.721.57, S1; One with the Kill: "the
  // critical result is treated as a modified 100"). The first answer holds.
  let injuryResult = null;
  const labels = [];
  const lines = [];
  for (const answer of answers ?? []) {
    if (!answer || typeof answer !== "object") continue;
    const n = Math.max(0, Math.trunc(Number(answer.raise) || 0));
    if (n > 0) { asked += n; labels.push(String(answer.label ?? "").trim()); }
    if (answer.voidDamage === true) voidDamage = true;
    const set = Math.trunc(Number(answer.injuryResult));
    if (injuryResult === null && Number.isFinite(set) && set >= 1 && set <= 100) injuryResult = set;
    const said = String(answer.line ?? "").trim();
    if (said) lines.push(said);
  }
  const room = at < 1 ? 0 : (LADDER.length - 1) - at;
  const steps = Math.min(asked, room);
  return { steps, to: steps > 0 ? LADDER[at + steps] : from, voidDamage, label: labels.filter(Boolean).join(", ") || "A special rule", lines, ...(injuryResult !== null ? { injuryResult } : {}) };
}

