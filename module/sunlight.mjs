/**
 * Sunlight Weakness and Vulnerability (3.627.0; reworked 3.721.79, R-0141).
 *
 * Sunlight Weakness: "If this creature begins its turn in sunlight, it is
 * injured 2 and slowed 2 for as long as it remains in the sunlight." Sunlight
 * Vulnerability adds 2 Essence damage per level each turn, and "it is also
 * treated as having Sunlight Weakness". Pillars of Faith's Fast Healing:
 * "suppressed while Sunlight Weakness applies".
 *
 * WHO SAYS A CREATURE IS IN THE SUN. Foundry knows scene darkness and token
 * light; it does not know whether the fiction is outdoors at noon. From
 * 3.627.0 the GM marked a scene Sunlit (or a token In sunlight), and a card
 * was posted at the start of every turn: "Still in sunlight", or the reminder
 * on a scene marked neither. Graham, 19 December 2026: it "produces a message
 * in the chat log every round in a combat and is very busy. I would like you
 * to create this as a condition that the player can check on or off
 * manually." His answers to the questions that followed:
 *
 *   - ticking In Sunlight applies injured 2 and slowed 2; unticking puts back
 *     what the creature had before;
 *   - the scene and token Sunlit settings are removed: the condition is the
 *     only switch;
 *   - Sunlight Vulnerability's damage is still applied at the start of each
 *     turn while the condition is ticked, with one short card;
 *   - the per-turn reminder card goes entirely.
 *
 * Pure.
 */
/** The condition a player ticks. */
export const IN_SUNLIGHT = "inSunlight";
/** The actor flag recording that Sunlight Weakness is on it, and what it replaced. */
export const SUNLIGHT_STATE_FLAG = "sunlightWeakness";
/** What Sunlight Weakness applies. */
export const SUNLIGHT_CONDITIONS = Object.freeze([
  Object.freeze({ key: "injured", value: 2 }),
  Object.freeze({ key: "slowed", value: 2 })
]);

/**
 * The values to put back when the creature leaves the sunlight.
 *
 * What it held before is restored — unless something else has since raised
 * a condition past what the sunlight set, in which case that is left alone:
 * the sun is not taking away an injury the sun did not give.
 *
 * @param {object} before {key: value} held when the sunlight was applied
 * @param {object} current {key: value} held now
 * @returns {object} {key: value} to set (0 = remove)
 */
export function sunlightRestore(before = {}, current = {}) {
  const out = {};
  for (const { key, value } of SUNLIGHT_CONDITIONS) {
    const now = Math.max(0, Math.trunc(Number(current?.[key]) || 0));
    const was = Math.max(0, Math.trunc(Number(before?.[key]) || 0));
    if (now > value) continue;
    if (now !== was) out[key] = was;
  }
  return out;
}

/** Is this effect's healing rate one the sunlight suppresses? */
export function suppressedInSunlight(effect) {
  return effect?.flags?.["trg-prime"]?.suppressedInSunlight === true;
}

/**
 * Does a status change touch In Sunlight? `statuses` is an effect's status
 * set (or array); the answer for the create and delete hooks.
 */
export function isInSunlightStatus(statuses) {
  if (!statuses) return false;
  if (statuses instanceof Set) return statuses.has(IN_SUNLIGHT);
  return Array.from(statuses).includes(IN_SUNLIGHT);
}
