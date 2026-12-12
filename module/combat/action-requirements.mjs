/**
 * THE REQUIREMENTS LINES THAT ARE CHECKED (3.721.44). Pure; no Foundry.
 *
 * Graham's ruling of 12 December 2026, on the Basic Actions audit: "Please
 * enforce requirement lines for aim, crawl, Grapple/Trip/Disarm & escape."
 * (Shove's push stays manual.)
 *
 * Each action's "Requirements" line was printed on its card and nothing
 * checked it: an aiming swordsman, a standing crawler, a sword-and-board
 * fighter tripping with no hand free, an Escape from nothing. Each is now
 * refused with the reason, before any AP is spent, as a reach refusal is.
 *
 * The lines, from the Core Rulebook's Basic Actions (Chapter 4):
 *   Aim      "You are wielding a missile weapon and can see a target."
 *   Crawl    "You are prone and your Speed is at least 10 feet."
 *   Grapple  "You have at least one free hand or have your target grappled
 *            or immobilised."
 *   Trip     "You have at least one hand free."
 *   Disarm   "You have at least one hand free."
 *   Escape   — the action breaks you free of Grabbed or Immobilised, so it
 *            needs one of them to break.
 *
 * READINGS (stated for Graham, in the release notes):
 *   - A missile weapon is an equipped weapon whose attack mode is
 *     "missile" (bows, crossbows, slings, firearms); a thrown weapon is not
 *     one. "Can see a target" is left to the table: the system does not
 *     know what a creature can see.
 *   - A held weapon with the action's own trait (Trip, Disarm, Grapple) is
 *     the hand that makes the attempt, as 3.705.0 already reads it for
 *     reach ("uses the weapon's reach"), so it needs no other hand free.
 *   - Grapple's "your target grappled or immobilised" is the targeted
 *     creature being Grabbed or Immobilised.
 */

/** The actions this module answers for. */
export const REQUIREMENT_KEYS = Object.freeze(["aim", "crawl", "grappleAttack", "tripAttack", "disarmAttack", "escape"]);

/** The trait a weapon needs to make each manoeuvre itself. */
const MANOEUVRE_TRAIT = Object.freeze({ grappleAttack: "grapple", tripAttack: "trip", disarmAttack: "disarm" });

const has = (set, key) => (set instanceof Set ? set.has(key) : Array.isArray(set) && set.includes(key));

function traitList(weapon) {
  return String(weapon?.system?.traits ?? "").toLowerCase().split(/[,;]/).map((t) => t.trim()).filter(Boolean);
}

/** Equipped weapons. */
function equippedWeapons(items) {
  return Array.from(items ?? []).filter((i) => i?.type === "weapon" && i?.system?.equipped);
}

/**
 * Why this action may not be taken now, or null when its Requirements line
 * is met (or it has none this module checks).
 *
 * @param {string} key the basic action's key
 * @param {object} state
 * @param {Array} state.items the actor's items
 * @param {boolean} state.freeHand `hasFreeHandAvailable` for the actor
 * @param {Set<string>|string[]} state.conditions the actor's condition keys
 * @param {Set<string>|string[]} [state.targetConditions] the target's
 * @param {number} [state.speed] land Speed in feet
 * @returns {string|null}
 */
export function requirementRefusal(key, { items = [], freeHand = true, conditions = [], targetConditions = [], speed = 30 } = {}) {
  switch (key) {
    case "aim": {
      const missile = equippedWeapons(items).some((w) => String(w.system?.attackMode ?? "") === "missile");
      return missile ? null : "you are not wielding a missile weapon (Requirements: You are wielding a missile weapon and can see a target)";
    }
    case "crawl": {
      if (!has(conditions, "prone")) return "you are not prone (Requirements: You are prone and your Speed is at least 10 feet)";
      if (Number(speed) < 10) return "your Speed is below 10 feet (Requirements: You are prone and your Speed is at least 10 feet)";
      return null;
    }
    case "grappleAttack":
    case "tripAttack":
    case "disarmAttack": {
      if (freeHand) return null;
      const trait = MANOEUVRE_TRAIT[key];
      if (equippedWeapons(items).some((w) => traitList(w).includes(trait))) return null;
      if (key === "grappleAttack" && (has(targetConditions, "grabbed") || has(targetConditions, "immobilised"))) return null;
      return key === "grappleAttack"
        ? "you have no free hand and your target is not grabbed or immobilised (Requirements: You have at least one free hand or have your target grappled or immobilised)"
        : "you have no hand free (Requirements: You have at least one hand free)";
    }
    case "escape":
      return has(conditions, "grabbed") || has(conditions, "immobilised")
        ? null
        : "you are not Grabbed or Immobilised, so there is nothing to escape from";
    default:
      return null;
  }
}
