/**
 * A CRITICAL TRIP'S DAMAGE (3.721.44). Pure.
 *
 * Trip Attack, Critical (Chapter 4): "The target falls and lands prone,
 * taking the result of the attack as a Tiny Unarmed attack." Graham's
 * ruling of 12 December 2026: "Fix … trip damage".
 *
 * READING (stated in the release notes): the core's Unarmed Strike (1d4
 * subdual, authored at Medium) stepped to Tiny on the Creature Codex's size
 * ladder, the one ladder every natural attack is resized on — 1d2 — with no
 * ability modifier, since it is the fall that hurts. Subdual, as the Unarmed
 * Strike is.
 */

import { resizedNaturalDamage } from "../companion.mjs";

/** The core Unarmed Strike, as the weapons pack authors it. */
const UNARMED_STRIKE = Object.freeze({ damage: "1d4", damageType: "subdual", size: "medium" });

/** @returns {{formula: string, type: string}} */
export function tripFallDamage(unarmed = UNARMED_STRIKE) {
  const formula = resizedNaturalDamage(unarmed.damage, unarmed.size, "tiny") ?? unarmed.damage;
  return { formula, type: unarmed.damageType };
}
