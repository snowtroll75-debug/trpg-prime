/**
 * CONSUMABLES STACK (3.721.38, R-0095).
 *
 * Graham, 10 December 2026: "consumable items of the same type should have
 * their quantities stack on the sheet." Ruled the same day: consumables and
 * ammunition stack; existing duplicate rows are left as they are, and only
 * what is added from now on joins a stack.
 *
 * Adding a Health elixir to a character who already carries one used to
 * create a second "Health" row of 1. It now raises the first row to 2.
 *
 * WHAT COUNTS AS THE SAME ITEM. Everything must match except how many there
 * are, as for party transfers (findMergeTarget, party.mjs): name, type, every
 * stored `system` field and every flag. So a Health crafted at level 3 is not
 * a Health at level 1, a coated arrow is not a plain one, and an elixir with
 * a use spent is not a fresh one. When in doubt the rows stay apart, which is
 * only untidy; merging wrongly would lose what made the two different.
 *
 * Set aside before comparing, because they say where the item is or where it
 * came from rather than what it is:
 *   - quantity: the thing being added up;
 *   - equipped, stowed, invested: carry state;
 *   - the `addedFrom` flag: which pack the picker took it from. Without
 *     this, an elixir bought from the picker never stacked with one
 *     dragged from the compendium.
 *
 * Pure, so the harness runs it.
 */

import { flagsToCompare } from "./containers.mjs";

const SYSTEM_ID = "trg-prime";

/** Graham's ruling: consumables and ammunition. Gear, weapons, armour and shields keep their own rows. */
export const STACKABLE_ITEM_TYPES = Object.freeze(["consumable", "ammunition"]);

/** Does an item of this type stack? */
export function isStackable(item) {
  return STACKABLE_ITEM_TYPES.includes(String(item?.type ?? ""));
}

/** The stored data, whether this is a document or the plain data about to create one. */
function stored(item) {
  return item?._source ?? item ?? {};
}

/** What has to match for two items to be one stack. */
export function stackFingerprint(item) {
  const source = stored(item);
  const system = { ...(source.system ?? {}) };
  delete system.quantity;
  delete system.equipped;
  delete system.stowed;
  delete system.invested;
  const flags = flagsToCompare(source.flags);
  if (flags[SYSTEM_ID] && typeof flags[SYSTEM_ID] === "object") {
    delete flags[SYSTEM_ID].addedFrom;
    if (!Object.keys(flags[SYSTEM_ID]).length) delete flags[SYSTEM_ID];
  }
  return JSON.stringify(sortedKeys({
    name: String(source.name ?? ""),
    type: String(source.type ?? ""),
    system,
    flags
  }));
}

/** Key order must not decide a match: a copy rebuilt field by field is the same item. */
function sortedKeys(value) {
  if (Array.isArray(value)) return value.map(sortedKeys);
  if (value && typeof value === "object") {
    const out = {};
    for (const key of Object.keys(value).sort()) out[key] = sortedKeys(value[key]);
    return out;
  }
  return value;
}

/**
 * The row an incoming item should join, or null to give it its own.
 *
 * @param {object[]} existing the actor's items
 * @param {object} incoming the item data about to be created
 */
export function findStackTarget(existing = [], incoming = null) {
  if (!incoming || !isStackable(incoming)) return null;
  const want = stackFingerprint(incoming);
  return Array.from(existing ?? []).find((item) => isStackable(item) && stackFingerprint(item) === want) ?? null;
}

/** How many an incoming item brings. A missing quantity is one; a nonsense one is one. */
export function incomingQuantity(incoming) {
  const raw = Number(stored(incoming)?.system?.quantity ?? 1);
  return Number.isFinite(raw) && raw >= 1 ? Math.floor(raw) : 1;
}

/** The stack's new quantity once the incoming item joins it. */
export function stackedQuantity(target, incoming) {
  const held = Number(stored(target)?.system?.quantity ?? 1);
  const have = Number.isFinite(held) && held > 0 ? Math.floor(held) : 0;
  return have + incomingQuantity(incoming);
}
