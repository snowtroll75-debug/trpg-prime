/**
 * THE SHEET'S REST AND DAILY PREPARATION — the rules, pure (3.721.36, R-0093).
 *
 * Graham, 10 December 2026: "The PC/NPC actor sheet currently has a number of
 * different rest options that I would like to merge into one button … Natural
 * Healing and PP Recovery. Rather than the two separate buttons, I would like
 * to remove these and add them to the Daily Preparation button. I would like
 * when clicked this button to ask how long the character is resting for and
 * then ask if they need to daily prep if the amount of time rested is 8 hours
 * or more. When clicked, this button will also prompt for Healing Trance and
 * Power Recovery if applicable."
 *
 * His rulings on the four open points, the same day:
 *
 *   THE THRESHOLD   the character's full-night length (`fullRestHours`): 8 for
 *                   most, 4 for a tranced Elf — the Daily Preparation gate's
 *                   own figure.
 *   THE ACTIVITY    asked: Sleeping, Resting or Active, as the party Rest
 *                   macro asks, Sleeping first.
 *   ALREADY RESTED  a full rest on record that no preparation has used offers
 *                   "Daily Preparation only", so the party macro's night is
 *                   not rested twice.
 *   APPLICABLE      Healing Trance and Power Recovery are Meditation's Trained
 *                   Actions: offered to a character trained in Meditation (or
 *                   with a feature that unlocks the action untrained), Power
 *                   Recovery only with a PP pool, Healing Trance only below
 *                   full HP. Neither is attempted when Active.
 *
 * The rest itself is the party Rest macro's, one actor at a time
 * (`performRestForActor`): Natural Healing, PP recovery, Fatigue, Doomed, Soul
 * Drain, trance, food and water, the Dying rule and the `lastRest` stamp the
 * preparation gate reads. Nothing here recomputes any of it.
 *
 * Pure; no Foundry.
 */

/** The activities a rest may be, in the order the dialog offers them. */
const REST_ACTIVITIES = Object.freeze(["sleeping", "resting", "active"]);

/**
 * Which Meditation attempts the dialog offers this character.
 *
 * @param {object} state
 * @param {number} [state.meditationRanks]
 * @param {string[]} [state.untrainedActions] action keys a feature unlocks untrained
 * @param {number} [state.hp] current HP
 * @param {number} [state.maxHP]
 * @param {number} [state.maxPP]
 * @returns {{healingTrance: boolean, powerRecovery: boolean}}
 */
export function meditationRestOffers({ meditationRanks = 0, untrainedActions = [], hp = 0, maxHP = 0, maxPP = 0 } = {}) {
  const unlocked = new Set((Array.isArray(untrainedActions) ? untrainedActions : [])
    .map((k) => String(k ?? "").trim().toLowerCase()).filter(Boolean));
  const trained = (Number(meditationRanks) || 0) >= 1;
  const may = (key) => trained || unlocked.has(key.toLowerCase());
  return {
    healingTrance: may("healingTrance") && (Number(maxHP) || 0) > 0 && (Number(hp) || 0) < (Number(maxHP) || 0),
    powerRecovery: may("powerRecovery") && (Number(maxPP) || 0) > 0
  };
}

/**
 * Has this rest made the character fully rested, so that Daily Preparation is
 * offered? The hours are the rest's BENEFIT hours (the stamp `lastRest.hours`,
 * which a trance scales), against the character's full-night length. An Active
 * stretch is not rest, however long.
 *
 * @param {object} state
 * @param {number|null} state.restedHours `lastRest.hours` after the rest
 * @param {number} state.requiredHours `fullRestHours(actor)`
 * @param {string} state.activity
 * @returns {boolean}
 */
export function restOffersPreparation({ restedHours = null, requiredHours = 8, activity = "sleeping" } = {}) {
  if (String(activity) === "active") return false;
  if (restedHours === null || restedHours === undefined) return false;
  const need = Math.max(1, Number(requiredHours) || 8);
  return (Number(restedHours) || 0) >= need;
}

/**
 * Is a full rest already on record that no Daily Preparation has used? Then
 * the button offers "Daily Preparation only" before asking for a rest.
 *
 * @param {object|null} lastRest the `lastRest` flag: `{hours, at, activity?, prepared?}`
 * @param {number} requiredHours `fullRestHours(actor)`
 * @returns {boolean}
 */
export function unusedFullRest(lastRest, requiredHours = 8) {
  if (!lastRest || typeof lastRest !== "object") return false;
  if (lastRest.prepared) return false;
  // An Active stretch is not a rest (a record from before 3.721.36 names no
  // activity, and is read as the rest it was stamped as).
  if (String(lastRest.activity ?? "") === "active") return false;
  if (lastRest.hours === null || lastRest.hours === undefined) return false;
  return (Number(lastRest.hours) || 0) >= Math.max(1, Number(requiredHours) || 8);
}

/**
 * The `lastRest` flag once a Daily Preparation has used it: the same record,
 * marked. A new rest writes a new record without the mark.
 *
 * @param {object|null} lastRest
 * @returns {object|null}
 */
export function lastRestPrepared(lastRest) {
  if (!lastRest || typeof lastRest !== "object") return null;
  return { ...lastRest, prepared: true };
}

/**
 * The rest dialog's answers, read into `performRestForActor`'s options. A
 * Meditation attempt the character was not offered is never passed through,
 * whatever the form says.
 *
 * @param {object} form the dialog's FormData object
 * @param {{healingTrance: boolean, powerRecovery: boolean}} offers
 * @returns {object}
 */
export function sheetRestOptions(form, offers) {
  const f = form ?? {};
  const activity = REST_ACTIVITIES.includes(String(f.activity)) ? String(f.activity) : "sleeping";
  const hours = Math.max(0, Math.floor(Number(f.hours) || 0));
  return {
    hours,
    activity,
    safeEnvironment: Boolean(f.safeEnvironment),
    attemptHealingTrance: Boolean(offers?.healingTrance && f.healingTrance && activity !== "active"),
    attemptPowerRecovery: Boolean(offers?.powerRecovery && f.powerRecovery && activity !== "active"),
    sustainingASpell: Boolean(f.sustaining),
    ate: Boolean(f.ate),
    drank: Boolean(f.drank)
  };
}
