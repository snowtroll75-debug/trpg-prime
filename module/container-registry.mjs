/**
 * THE SOURCEBOOKS' CONTAINERS (3.721.132, R-0210). Imports nothing, on purpose:
 * module-api.mjs is loaded before items.mjs has finished, and reaching this
 * list through containers.mjs made a circle of the two.
 */
/** The sourcebooks' containers, by name. */
const registered = new Map();

/**
 * Add a module's container.
 *
 * @param {string} name as the item is called, in any case
 * @param {{lbs?: number|null, takes?: object[], only?: object, amount?: object, sheath?: boolean, quick?: boolean}} spec
 *   see the top of containers.mjs; a kind is `{ label, count, types, name, traits, size, strict }`, all but the first optional
 * @returns {boolean}
 */
export function registerContainer(name, spec) {
  const key = String(name ?? "").trim().toLowerCase();
  if (!key || !spec || typeof spec !== "object" || !["lbs", "takes", "amount"].some((k) => k in spec)) return false;
  registered.set(key, Object.freeze({ ...spec }));
  return true;
}

/** What a module said of this one, by lower-case name. */
export const addedContainer = (name) => registered.get(name) ?? null;
