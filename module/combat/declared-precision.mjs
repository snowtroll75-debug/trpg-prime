/**
 * DECLARED PRECISION DICE (3.721.49, E4; Dreams & Shadows' Nightblade).
 *
 *   Shadow Attack: "Once per round, when you successfully Strike a Flanked or
 *   Flat-Footed creature with either a melee weapon, or a ranged weapon
 *   within the weapon's first range category, you inflict 1d6 additional
 *   precision damage. This additional damage increases by 1d6 when your
 *   Stealth reaches 4 ranks, and again at 8, 12, 16 and 20 ranks."
 *
 * The Rogue's Sneak Attack (rogue.mjs) is the neighbour. It differs in its
 * dice (every 3 ranks), its weapons (agile or finesse melee, any ranged) and
 * its limit (none). Graham, 13 December 2026: the target test is Sneak
 * Attack's own, flanked by any two of the attacker's allies or Flat-Footed
 * for any reason (Q5), and the dice STACK with Sneak Attack or Stealthy
 * Strike (Q4), as a separate ability with its own once-a-round limit.
 *
 * Declared on the granting item:
 *
 *   flags.trg-prime.precisionDice = {
 *     label: "Shadow Attack", base: 1,
 *     perRanks: { skill: "stealth", from: 4, every: 4, max: 5 },
 *     melee: true, ranged: "first", oncePerRound: true
 *   }
 *
 * Pure: no Foundry.
 */

const FLAG = "trg-prime";
const whole = (v, d = 0) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? n : d; };

/** Every precision-dice declaration among these carriers. */
export function declaredPrecisionDice(carriers = []) {
  const out = [];
  for (const c of carriers ?? []) {
    if (!c || c.disabled) continue;
    if (c.type === "ability" && c.system?.active === false) continue;
    const raw = c.flags?.[FLAG]?.precisionDice;
    if (!raw || typeof raw !== "object") continue;
    const per = raw.perRanks && typeof raw.perRanks === "object" ? raw.perRanks : null;
    const label = String(raw.label ?? c.name ?? "Precision").trim();
    out.push({
      key: label.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      label,
      base: Math.max(0, whole(raw.base, 1)),
      perRanks: per ? { skill: String(per.skill ?? "stealth").toLowerCase(), from: Math.max(1, whole(per.from, 1)), every: Math.max(1, whole(per.every, 1)), max: Math.max(0, whole(per.max, 99)) } : null,
      melee: raw.melee !== false,
      ranged: raw.ranged === "any" ? "any" : (raw.ranged === false ? "none" : "first"),
      oncePerRound: raw.oncePerRound !== false
    });
  }
  return out;
}

/** How many d6: the base, plus one at `from` ranks and each `every` after, to `max`. */
export function precisionDiceCount(decl, skillRanks = {}) {
  if (!decl) return 0;
  const per = decl.perRanks;
  if (!per) return decl.base;
  const ranks = Math.max(0, whole(skillRanks?.[per.skill], 0));
  const steps = ranks >= per.from ? 1 + Math.floor((ranks - per.from) / per.every) : 0;
  return decl.base + Math.min(per.max, steps);
}

/**
 * The weapon half: a melee Strike, or a ranged one (a thrown weapon thrown)
 * within its first range category.
 */
export function precisionWeaponEligible(decl, { isRanged = false, rangeBand = "" } = {}) {
  if (!decl) return false;
  if (!isRanged) return decl.melee;
  if (decl.ranged === "any") return true;
  if (decl.ranged === "none") return false;
  return String(rangeBand ?? "").trim().toLowerCase() === "first";
}

/** The round key for "once per round": the combat and round, or null out of combat. */
export function precisionRoundKey(combatId = "", round = 0) {
  return combatId && Number(round) > 0 ? `${combatId}:${Number(round)}` : null;
}

/**
 * The declared dice this Strike adds.
 *
 * @param {object[]} declared declaredPrecisionDice(...)
 * @param {object} state
 * @param {boolean} state.targetQualifies flanked or Flat-Footed (Sneak Attack's test)
 * @param {boolean} state.isRanged
 * @param {string} state.rangeBand "first", "second", …
 * @param {object} state.skillRanks { stealth: n }
 * @param {string|null} state.roundKey precisionRoundKey(...)
 * @param {object} state.used the attacker's `declaredPrecisionRound` flag: { [key]: roundKey }
 * @returns {Array<{key, label, dice, roundKey}>}
 */
export function precisionDiceFor(declared = [], { targetQualifies = false, isRanged = false, rangeBand = "", skillRanks = {}, roundKey = null, used = {} } = {}) {
  if (!targetQualifies) return [];
  const out = [];
  for (const decl of declared ?? []) {
    if (decl.oncePerRound && roundKey && used?.[decl.key] === roundKey) continue;
    if (!precisionWeaponEligible(decl, { isRanged, rangeBand })) continue;
    const dice = precisionDiceCount(decl, skillRanks);
    if (dice > 0) out.push({ key: decl.key, label: decl.label, dice, roundKey: decl.oncePerRound ? roundKey : null });
  }
  return out;
}
