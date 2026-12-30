/**
 * Carrying things: what raises your allowance, and what stops counting
 * against it (Core 3.1, Chapter 6, and the wondrous items that bend it).
 *
 * THREE DISTINCT MECHANICS, easy to conflate and worth keeping apart:
 *
 * 1. WHAT YOU CAN CARRY. Weight Allowance is 50 + Strength x 10, and a
 *    few things raise the Strength that figure is worked out from — the
 *    Hauler feat's +2, and a worn Backpack's +1. Neither touches
 *    Strength itself; both touch only the allowance.
 * 2. WHAT COUNTS AS CARRIED. A Never-Ending Stash Sack "magically
 *    adjusts and always weighs the same amount, regardless of the weight
 *    of the objects placed within it" — so what is inside one is not
 *    weight you are carrying at all.
 * 3. WHAT WILL FIT. Each sack has a printed capacity, and stowing more
 *    than that is a thing the sheet should say out loud rather than
 *    silently allow.
 *
 * CONTAINERS (3.721.131, R-0209): until that release a `stowed` tickbox stood
 * in for one, and this file kept the sums. An item now says which container
 * it is in, and containers.mjs answers every question about that; `stowed`
 * stays as the mark of something in a Stash Sack.
 *
 * Pure and Foundry-free.
 */

import { declaredCarryStrength } from "./focus-declarations.mjs";
import { stashLoad } from "./containers.mjs";

export { itemStashCapacity } from "./containers.mjs";

/**
 * What a worn item adds to the Strength that Weight Allowance is worked
 * out from, by item name.
 *
 * "+1 Str for carrying capacity" — the Backpack's own printed line.
 * SADDLEBAGS ARE THE SECOND (3.576.0; Graham's R8): "When wearing
 * saddlebags, an animal's Strength score is considered 1 higher for
 * carrying capacity" — so an entry can say it is for an ANIMAL wearer
 * only. Still keyed by name, because the Backpack already is and a world
 * copy of one carries no flag; `verify-chapter6-gear-161-170` opens the
 * gear pack and fails if either name stops being a real item.
 */
export const CARRY_STRENGTH_ITEMS = Object.freeze({
  backpack: Object.freeze({ value: 1, animalOnly: false }),
  saddlebags: Object.freeze({ value: 1, animalOnly: true })
});

/** The Hauler feat: "strength is considered to be 2 higher". */
export const HAULER_STRENGTH = 2;

/**
 * The bonus to the Strength used for Weight Allowance — never to
 * Strength itself.
 *
 * NON-STACKING PER SOURCE. Two Backpacks are two Backpacks, not +2:
 * the rule is a property of wearing one, and a character festooned with
 * six of them is a character who has found a bug. Hauler and a Backpack
 * DO stack with each other, because they are different rules.
 *
 * @param {object} options
 * @param {string[]} [options.featNames]
 * @param {object[]} [options.items]
 * @returns {number}
 */
export function carryStrengthBonus({ featNames = [], items = [], animal = false } = {}) {
  const feats = new Set((featNames ?? []).map((n) => String(n ?? "").trim().toLowerCase()));
  const hauler = feats.has("hauler") ? HAULER_STRENGTH : 0;

  const worn = new Set();
  for (const item of items ?? []) {
    if (!item?.system?.equipped) continue;
    const key = String(item?.name ?? "").trim().toLowerCase();
    if (!Object.hasOwn(CARRY_STRENGTH_ITEMS, key)) continue;
    // SADDLEBAGS ON A PERSON ARE A BAG, not a bonus.
    if (CARRY_STRENGTH_ITEMS[key].animalOnly && animal !== true) continue;
    worn.add(key);
  }
  const fromItems = [...worn].reduce((total, key) => total + CARRY_STRENGTH_ITEMS[key].value, 0);

  // DECLARED (3.664.0): `carryStrength` on any owned item.
  return hauler + fromItems + declaredCarryStrength(items);
}

/**
 * Is this creature an animal, for the Saddlebags? An animal companion,
 * or anything whose creature type is Animal.
 *
 * @param {string} actorType the Foundry actor type
 * @param {object} actorSystem
 * @returns {boolean}
 */
export function carriesAsAnimal(actorType, actorSystem) {
  if (String(actorType ?? "") === "companion") return true;
  return String(actorSystem?.details?.creatureType ?? "").trim().toLowerCase() === "animal";
}

/**
 * The stowage line for the sheet: what is in the Stash Sacks, what they will
 * take, and what of it is carried all the same.
 *
 * INVESTED, NOT MERELY OWNED. Every Stash Sack carries the Invested trait; one
 * in the cart is not one you are using. The excess over a sack's capacity IS
 * carried (3.617.0, Graham's R22 of block 37), and with no invested sack that
 * is all of it.
 */
export function stowageSummary(items = []) {
  const { stowed, capacity, count, over } = stashLoad(items);
  const tidy = (n) => Math.round(n * 100) / 100;
  return {
    stowed: tidy(stowed),
    capacity,
    count,
    over: tidy(over),
    hasStash: capacity > 0,
    // Shown with no sack too, when something is still stowed (a sack taken
    // off or un-invested): its contents are now carried (R22).
    shown: capacity > 0 || count > 0
  };
}
