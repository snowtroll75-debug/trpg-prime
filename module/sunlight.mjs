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
 * TAKE OFF WHAT THE SUN ADDED (3.721.79, R-0141), when `after` (what the
 * creature held just after the sun's conditions went on) is recorded.
 * Injured ADDS: a creature already injured 1 becomes injured 3 in the sun,
 * and the old rule below read that 3 as "raised past the sun's 2 by
 * something else" and left it, so the creature kept 2 Injured the sun had
 * given. Found in the 3.721.79 live test. The sun's share is after − before;
 * whatever has happened since, that share comes off and nothing more: the
 * sun is not taking away an injury the sun did not give.
 *
 * WITHOUT `after` (a weakness applied before 3.721.79): the old rule. What
 * it held before is restored, unless the value is now past what the sun
 * sets, which is left alone.
 *
 * @param {object} before {key: value} held when the sunlight was applied
 * @param {object} current {key: value} held now
 * @param {object|null} [after] {key: value} held just after it was applied
 * @returns {object} {key: value} to set (0 = remove)
 */
export function sunlightRestore(before = {}, current = {}, after = null) {
  const out = {};
  const n = (o, key) => Math.max(0, Math.trunc(Number(o?.[key]) || 0));
  for (const { key, value } of SUNLIGHT_CONDITIONS) {
    const now = n(current, key);
    const was = n(before, key);
    if (after) {
      const share = Math.max(0, n(after, key) - was);
      const target = Math.max(0, now - share);
      if (target !== now) out[key] = target;
      continue;
    }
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
