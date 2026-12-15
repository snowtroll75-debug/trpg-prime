/**
 * STRIKE RIDERS (3.721.57, S1; Dreams & Shadows Block 7b).
 *
 * The Assassin, Rogue, Mastermind and Ranger feats of Dreams & Shadows'
 * Chapter 5 add to a Strike once its target, Sneak Attack and Death Mark are
 * known: Armour Gap ("ignore an amount of the target's DR equal to your Class
 * Bonus"), Killer's Patience ("Advantage on its attack roll and an additional
 * 2d6 precision damage"), Perfect Killing Angle ("+2 base damage … one damage
 * die … the Deadly trait"), Ruthless Precision ("increase the resulting
 * critical result by 5"), Exploit Opening and Stalker's Ambush ("the Keen
 * trait and +2 base damage"). Each is asked through `registerStrikeRider`:
 *
 *   fn(ctx) → null, an answer, or a list of answers
 *
 * ctx (what the Strike knows before its roll):
 *   { attacker, target, weapon, sneakAttack, deathMark, hidden, flatFooted,
 *     flatFootedBy, flanked, melee, ranged, thrown, agile, finesse, unarmed,
 *     weaponGroup, weaponTraits, deadly, keen, isReaction, roundKey, turnKey }
 *
 *   `sneakAttack`  this Strike deals Sneak Attack (or Stealthy Strike) dice
 *   `deathMark`    the target is the attacker's Death Mark
 *   `hidden`       the attacker is Hidden, Undetected, Unnoticed or Invisible
 *   `flatFooted`   the target is Flat-Footed to this Strike, by any cause
 *   `flatFootedBy` the declaring label when it is Flat-Footed to this attacker
 *                  only (Sense Weakness, Showstopper), else ""
 *   `deadly`       the Strike has the Deadly trait already (the weapon's, or
 *                  the Death Mark's), before any rider
 *
 * An answer:
 *   { label, advantage, precisionDice, precision, baseDamage, ignoreDR, keen,
 *     deadly, criticalResultUp, line, spend }
 *
 *   `advantage`        true: the attack roll has Advantage
 *   `precisionDice`    extra precision d6 (precision dice are d6 throughout)
 *   `precision`        flat precision damage (Blood Signature's "+1 additional
 *                      precision damage … for every 3 ranks"), met as the
 *                      Knife Fighter's flat precision is
 *   `baseDamage`       flat damage added to the Strike's base damage
 *   `ignoreDR`         DR ignored on this Strike's damage (never below 0;
 *                      DR only: resistance and immunity are untouched)
 *   `keen`             true: the Strike has the Keen trait
 *   `deadly`           true: the Strike has the Deadly trait; already Deadly
 *                      (by any source, Graham, 15 December 2026), Deadly 2
 *   `criticalResultUp` added to the critical injury roll, upward only, as a
 *                      button on the injury card (Ruthless Precision)
 *   `line`             a line for the Strike's card
 *   `spend(result)`    awaited once the attack is resolved, with
 *                      `{ hits, missed, critical }`: a once-a-round or
 *                      one-shot rider records its use here
 *
 * Every rider is opt-in: a Strike nobody answers is unchanged.
 *
 * Pure: no Foundry.
 */

const whole = (v) => { const n = Math.trunc(Number(v)); return Number.isFinite(n) && n > 0 ? n : 0; };
const text = (v) => String(v ?? "").trim();

/** One answer, tidied; null when it adds nothing. */
export function normaliseStrikeRider(raw, fallbackLabel = "") {
  if (!raw || typeof raw !== "object") return null;
  const out = {
    label: text(raw.label) || text(fallbackLabel) || "A strike rider",
    advantage: raw.advantage === true,
    precisionDice: whole(raw.precisionDice),
    precision: whole(raw.precision),
    baseDamage: whole(raw.baseDamage),
    ignoreDR: whole(raw.ignoreDR),
    keen: raw.keen === true,
    deadly: raw.deadly === true,
    criticalResultUp: whole(raw.criticalResultUp),
    line: text(raw.line),
    spend: typeof raw.spend === "function" ? raw.spend : null
  };
  const adds = out.advantage || out.precisionDice || out.precision || out.baseDamage || out.ignoreDR || out.keen || out.deadly || out.criticalResultUp || out.line || out.spend;
  return adds ? out : null;
}

/**
 * Every rider's answers, folded into what the Strike reads.
 *
 * @param {Array} answers the riders' answers (each null, one or a list)
 * @param {{deadly?: boolean}} strike whether the Strike is Deadly before them
 * @returns {{riders, advantage, advantageLabels, precisionDice, precisionLines,
 *   precisionFlat, baseDamage, ignoreDR, keen, deadlyLevel, criticalResultUp, lines, spends}}
 */
export function foldStrikeRiders(answers = [], { deadly = false } = {}) {
  const riders = [];
  for (const a of answers ?? []) {
    for (const one of Array.isArray(a) ? a : [a]) {
      const r = normaliseStrikeRider(one);
      if (r) riders.push(r);
    }
  }
  const sum = (k) => riders.reduce((s, r) => s + r[k], 0);
  const grantsDeadly = riders.some((r) => r.deadly);
  return {
    riders,
    advantage: riders.some((r) => r.advantage),
    advantageLabels: riders.filter((r) => r.advantage).map((r) => r.label),
    precisionDice: sum("precisionDice"),
    precisionLines: riders.filter((r) => r.precisionDice).map((r) => ({ dice: r.precisionDice, label: r.label })),
    precisionFlat: riders.filter((r) => r.precision).map((r) => ({ flat: r.precision, label: r.label })),
    baseDamage: sum("baseDamage"),
    ignoreDR: sum("ignoreDR"),
    keen: riders.some((r) => r.keen),
    // DEADLY 2 (Perfect Killing Angle): "If the attack already possesses the
    // Deadly trait, increase the Deadly value to 2."
    deadlyLevel: grantsDeadly ? (deadly ? 2 : 1) : (deadly ? 1 : 0),
    criticalResultUp: sum("criticalResultUp"),
    lines: riders.map((r) => r.line).filter(Boolean),
    spends: riders.filter((r) => r.spend).map((r) => ({ label: r.label, spend: r.spend }))
  };
}

/**
 * The critical severity bands for a Deadly value, as `criticalSeverity` reads
 * them: `{ increment, deadlyShift }`. None: 5/15/25. Deadly: 5/14/23
 * (increment 9). Deadly 2: "5-12 for Minor, 13-21 for serious and 22+ for
 * deadly" — Serious from 13 and Deadly from 22, which is an increment of 8
 * with the Deadly band one higher.
 */
export function deadlyBands(deadlyLevel = 0) {
  const level = Math.max(0, Math.min(2, Math.trunc(Number(deadlyLevel) || 0)));
  if (level === 2) return { increment: 8, deadlyShift: 1 };
  return { increment: 10 - level, deadlyShift: 0 };
}

/** DR after a rider's ignored amount: never below 0. */
export function drAfterIgnored(dr, ignored = 0) {
  const pool = Math.max(0, Math.floor(Number(dr) || 0));
  return Math.max(0, pool - whole(ignored));
}
