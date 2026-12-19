/**
 * AN AURA TURNED ON OR OFF (3.721.89; Graham, 19 December 2026: "Any ability
 * with the Aura trait needs a toggle button so that the aura can be turned
 * off. This would be a free action.").
 *
 * Until now every aura was always on. Only the Codex's Elemental Aura printed
 * "may as a Free Action turn the aura on or off", and the only way to do it
 * was to untick the ability's Active box on its item sheet, which also left
 * its circle on the map. Graham extends that rule to every feat or ability
 * that carries the Aura trait.
 *
 * The switch is `flags.trg-prime.auraOff` on the item. It turns off the item's
 * auras and nothing else: a feat's other declarations (bonuses, conditionals)
 * keep working, which `system.active === false` would not do (see
 * declaration-carriers.mjs). An ability whose Active box is unticked still
 * counts as off, as it did from 3.631.0.
 *
 * On by default: an item that has never been switched has no flag.
 *
 * Pure, no Foundry API.
 */

const SYSTEM_ID = "trg-prime";
const AURA_OFF_FLAG = "auraOff";

/** The item types that carry a switch. Spells are cast and run their duration; gear has its own states. */
export const AURA_TOGGLE_TYPES = Object.freeze(["ability", "feat"]);

/**
 * The traits printed in brackets straight after the item's name at the start
 * of its text: "Aura of Command (aura, divinity, enchantment) The Marilith
 * emanates…". Read only when the Traits field is blank (3.721.90; found live
 * by Graham on the Marilith, whose Traits field was empty).
 */
function printedTraits(item) {
  const name = String(item?.name ?? "").trim();
  if (!name) return [];
  const text = String(item?.system?.description?.value ?? item?.system?.description ?? "")
    .replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
  if (!text.toLowerCase().startsWith(name.toLowerCase())) return [];
  const m = /^\s*\(([^()]{1,120})\)/.exec(text.slice(name.length));
  return m ? m[1].split(",") : [];
}

/**
 * Does the item print the Aura trait? Traits are a comma list ("Aura, Fear,
 * Save") or an array; when that field is blank, the list printed after the
 * name in its text.
 */
export function hasAuraTrait(item) {
  const raw = item?.system?.traits;
  let list = Array.isArray(raw) ? raw : String(raw ?? "").split(",");
  if (!list.some((t) => String(t ?? "").trim())) list = printedTraits(item);
  return list.some((t) => String(t ?? "").trim().toLowerCase() === "aura");
}

/** Is this item's aura switched off? */
export function auraSwitchedOff(item) {
  if (item?.flags?.[SYSTEM_ID]?.[AURA_OFF_FLAG] === true) return true;
  return item?.type === "ability" && item?.system?.active === false;
}

/**
 * Does the item get a toggle on the sheet? An ability or feat with the Aura
 * trait that actually puts out an aura (`emits`). Telepathy prints the trait
 * and emits nothing to switch.
 */
export function auraToggleable(item, emits) {
  return AURA_TOGGLE_TYPES.includes(item?.type) && hasAuraTrait(item) && Boolean(emits);
}

/** The update that switches the item on or off. Turning an ability on also ticks its Active box. */
export function auraToggleUpdate(item, turnOn) {
  const update = { [`flags.${SYSTEM_ID}.${AURA_OFF_FLAG}`]: !turnOn };
  if (turnOn && item?.type === "ability" && item?.system?.active === false) update["system.active"] = true;
  return update;
}

/** The chat line. */
export function auraToggleLine(actorName, itemName, turnOn) {
  const who = String(actorName ?? "").trim() || "The creature";
  const what = String(itemName ?? "").trim() || "its aura";
  return `${who} turns ${what} ${turnOn ? "on" : "off"} (a free action, 0 AP).`;
}

/** The row's tooltip. */
export function auraToggleHint(itemName, on) {
  return `${itemName}: aura ${on ? "on" : "off"}. Click to turn it ${on ? "off" : "on"} (a free action).`;
}

/**
 * Did this item update flip a switch? Both shapes: nested from code,
 * dotted from a sheet. `system.active` is included so unticking an
 * ability's Active box also takes its circle away.
 */
export function touchesAuraSwitch(changed) {
  if (!changed || typeof changed !== "object") return false;
  if (Object.hasOwn(changed, `flags.${SYSTEM_ID}.${AURA_OFF_FLAG}`)) return true;
  if (Object.hasOwn(changed, "system.active")) return true;
  if (Object.hasOwn(changed?.system ?? {}, "active")) return true;
  return Object.hasOwn(changed?.flags?.[SYSTEM_ID] ?? {}, AURA_OFF_FLAG);
}
