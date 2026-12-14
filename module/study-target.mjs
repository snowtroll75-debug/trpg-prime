/**
 * Study Target (Core, Chapter 4 — General Skill Actions, Trained). Pure
 * logic; the Foundry workflow lives in study-target-workflow.mjs.
 *
 * You may hold a number of "Studied Targets" equal to your Int plus your
 * level, plus one more for every 5 combined ranks across the six
 * "knowledge" skills. Per Graham: invested **ranks**, not the total
 * proficiency bonus (the rulebook's worked example labels them
 * "proficiency bonuses", but the rule text says "ranks", and ranks is the
 * intent).
 */

/** The six "knowledge" skills whose ranks feed the capacity bonus. */
export const KNOWLEDGE_SKILLS = Object.freeze([
  "arcana",
  "culture",
  "nature",
  "occultism",
  "planes",
  "religion"
]);

/**
 * A character's Studied Target capacity, with the breakdown kept so the
 * card and manager can show where the number came from.
 *
 * @param {object} system actor.system
 * @returns {{int:number, level:number, ranks:number, bonus:number, total:number}}
 */
export function studiedTargetCapacity(system, declared = null) {
  const int = Number(system?.attributes?.intelligence?.total ?? 0);
  const level = Number(system?.identity?.level ?? 0);
  const ranks = KNOWLEDGE_SKILLS.reduce(
    (sum, key) => sum + Number(system?.skills?.[key]?.ranks ?? 0),
    0
  );
  const bonus = Math.floor(ranks / 5);
  // A declared addition (3.721.53, C3): Memory Palace's two more.
  const declaredBonus = Math.max(0, Math.floor(Number(declared?.capacity) || 0));
  return { int, level, ranks, bonus, declared: declaredBonus, total: int + level + bonus + declaredBonus };
}

/**
 * DECLARED STUDY TARGET (3.721.53; Dreams & Shadows Block 6, seam C3). Memory
 * Palace (Somnari, Mnethri): "You may maintain two additional Studied Targets
 * beyond your normal maximum. Furthermore, when you use Study Target in only 1
 * round, you ignore the normal -2 circumstance penalty". A row
 * `studyTarget: { label, capacity, timeModifiers: { round: 0 } }` on a carrier
 * (an effect or a live ability) adds `capacity` to the maximum and replaces a
 * time option's modifier. Several rows: capacities add; for a time option, the
 * best (highest) replacement is used.
 *
 * @param {Array<object>} carriers
 * @returns {{capacity: number, timeModifiers: Object<string, number>, labels: string[]}}
 */
export function declaredStudyTarget(carriers = []) {
  let capacity = 0;
  const timeModifiers = {};
  const labels = [];
  for (const carrier of carriers ?? []) {
    const raw = carrier?.flags?.["trg-prime"]?.studyTarget;
    for (const row of Array.isArray(raw) ? raw : (raw && typeof raw === "object" ? [raw] : [])) {
      const add = Math.max(0, Math.floor(Number(row.capacity) || 0));
      capacity += add;
      for (const [key, value] of Object.entries(row.timeModifiers ?? {})) {
        const n = Number(value);
        if (!Number.isFinite(n)) continue;
        timeModifiers[key] = key in timeModifiers ? Math.max(timeModifiers[key], n) : n;
      }
      labels.push(String(row.label ?? carrier?.name ?? "").trim());
    }
  }
  return { capacity, timeModifiers, labels: labels.filter(Boolean) };
}

/** The time options with any declared replacements applied (C3). Pure. */
export function studyTimeOptions(declared = {}) {
  const swap = declared?.timeModifiers ?? {};
  return STUDY_TIME_OPTIONS.map((o) => (o.key in swap ? { ...o, modifier: swap[o.key], declared: true } : o));
}

/**
 * The time a character may spend, and the circumstance modifier it grants
 * the check. Base is one minute at no modifier; rushing costs accuracy,
 * lingering buys it. Values are Graham's: 1 round −2, 10 minutes +2,
 * 1 hour +5.
 */
export const STUDY_TIME_OPTIONS = Object.freeze([
  { key: "round", label: "1 round", modifier: -2 },
  { key: "minute", label: "1 minute", modifier: 0 },
  { key: "tenMinutes", label: "10 minutes", modifier: 2 },
  { key: "hour", label: "1 hour", modifier: 5 }
]);

/**
 * What a degree does to the study. The book gives Success, Failure and
 * Fumble; the rest interpolate the way the whole system does — a better
 * degree is at least a Success, a Partial is a retryable Failure, and a
 * Blunder is at least as bad as a Fumble.
 *
 * @param {string} degreeKey
 * @returns {"studied"|"retry"|"flawed"}
 */
export function studyDegreeResult(degreeKey) {
  switch (degreeKey) {
    case "heroic":
    case "critical":
    case "success":
      return "studied";
    case "fumble":
    case "blunder":
      return "flawed";
    default:
      // partial, failure, and anything unrecognised: no target, try again.
      return "retry";
  }
}
