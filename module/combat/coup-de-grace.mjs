/**
 * Coup de Grace (Chapter 4): "You automatically hit scoring the
 * maximum result for your attack (treat as 20 rolled). If the target
 * survives the attack, they must make a Level based Fortitude Saving
 * Throw or die. However, if the target is immune to critical hits,
 * the coup de grace does not deal critical damage or effects, nor
 * does it force the target to succeed at a saving throw or die."
 *
 * THE WEAPON'S STRIKE AT AN UNMODIFIED 20 (3.721.44; Graham's ruling of
 * 12 December 2026, "Fix … coup de grace"). Until 3.721.44 the hit and its
 * critical were computed here from the actor's bare Attack Bonus, the damage
 * was left to the player to roll and apply, and the GM was asked whether the
 * target was immune to criticals and whether it survived. The action now
 * makes the chosen weapon's own Strike with its d20 preset to an unmodified
 * 20 (`COUP_DE_GRACE_DICE`): the Strike pipeline hits, reads the critical at
 * the AV against this target, applies the damage through DR, resistance and
 * immunity, rolls the critical injury, and marks the critical injury-immune
 * for a creature immune to criticals. `coupDeGraceDamagePlan` then reads that
 * outcome for the save.
 *
 * HELPLESS. The rulebook never lists what "helpless" is. Read as a creature
 * that can neither act nor defend: Unconscious, Paralyzed, Petrified, or
 * Dying (which is unconscious). Stated for Graham in the release notes.
 *
 * "A Level based Fortitude Saving Throw" doesn't state whose level —
 * read here as the attacker's, matching the standard convention for
 * an effect one creature imposes on another, and flagged as an
 * interpretation rather than a confirmed reading, same as several
 * other ambiguous rules from this project's own audit history.
 */

import { levelDC } from "../dice/resolution.mjs";
import { effectiveDeathState } from "./turn-economy.mjs";

/** The conditions that make a creature helpless (see the header). */
const HELPLESS_CONDITIONS = Object.freeze(["unconscious", "paralyzed", "petrified", "dying"]);

/** The same, as a reader says it. */
export const HELPLESS_CONDITIONS_TEXT = "Unconscious, Paralyzed, Petrified or Dying";

/**
 * Whether a creature is helpless.
 *
 * @param {{hasCondition?: Function}} actor
 * @returns {boolean}
 */
export function isHelpless(actor) {
  return HELPLESS_CONDITIONS.some((key) => Boolean(actor?.hasCondition?.(key)));
}

/**
 * The d20 a coup de grace's Strike is made with: "treat as 20 rolled". A
 * single face of 20, not an exploding chain: "the maximum result for your
 * attack", which the Strike reads as an unmodified 20 (always a hit).
 */
export const COUP_DE_GRACE_DICE = Object.freeze({
  kind: "d20",
  chains: Object.freeze([Object.freeze({ faces: Object.freeze([20]), total: 20, chaos: false, exploded: false })]),
  chosen: Object.freeze({ faces: Object.freeze([20]), total: 20, chaos: false, exploded: false }),
  total: 20,
  chaos: false,
  unmodified: 20
});

/**
 * What follows the Strike: the save, or why there is none.
 *
 * @param {object|null} outcome the Strike's `attackOutcome`
 * @param {{dead: boolean}} state the target after the Strike's damage
 * @returns {{immune: boolean, save: boolean, reason: string|null}}
 */
export function coupDeGraceDamagePlan(outcome, { dead = false } = {}) {
  if (!outcome) return { immune: false, save: false, reason: "The Strike was not made, so there is no save." };
  const critical = outcome.critical ?? null;
  if (critical?.injuryImmune) return { immune: true, save: false, reason: null };
  if (dead) return { immune: false, save: false, reason: "{target} does not survive the attack." };
  return { immune: false, save: true, reason: null };
}

/**
 * The save-or-die Fortitude DC — level-based off THE CREATURE BEING KILLED
 * (Graham, 17 December 2026: "coup de grace DC is set by the character being
 * killed"). It had read the attacker's level since the action was built; the
 * rulebook's "a Level based Fortitude Saving Throw" did not say whose.
 *
 * @param {number} targetLevel
 * @returns {number}
 */
export function coupDeGraceSaveDC(targetLevel) {
  return levelDC(targetLevel);
}

/**
 * Whether the save-or-die failed and the target dies outright —
 * a Fortitude save against coupDeGraceSaveDC, instant death on
 * failure rather than a gradual Dying worsening (there's no
 * "surviving a failed coup de grace save," per the rulebook's own
 * "or die").
 *
 * @param {boolean} saveSucceeded
 * @param {number} baseDeathState
 * @param {number} [doomedValue]
 * @returns {{dead: boolean, dyingValue: number|null}}
 */
export function coupDeGraceSaveResult(saveSucceeded, baseDeathState, doomedValue = 0) {
  if (saveSucceeded) return { dead: false, dyingValue: null };
  const deathState = effectiveDeathState(baseDeathState, doomedValue);
  return { dead: true, dyingValue: deathState + 1 };
}
