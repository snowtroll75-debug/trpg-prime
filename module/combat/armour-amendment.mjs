/**
 * THE ARMOUR'S DAMAGE FOR REDUCING A CRITICAL, LOWERED (3.721.16; Echoes of
 * Steel's Hardened by Experience, seam D52, approved by Graham on 4 December
 * 2026: "Go ahead").
 *
 *   "any armour damage you take from reducing the effects of a critical hit
 *    are lowered by 25%."
 *
 * On an applied effect or an active ability of the wearer:
 *
 *   flags.trg-prime.armourAmendment = { reduction: 0.25, label }
 *
 * The amendment's damage (the base die times the severity) is lowered by the
 * fraction, rounded down in the wearer's favour (the damage kept is rounded
 * down). The largest reduction declared holds; never more than all of it.
 * The mage-armour and bracers pool is untouched: it is not worn armour.
 *
 * Pure.
 */
const SYSTEM_ID = "trg-prime";
export const ARMOUR_AMENDMENT_FLAG = "armourAmendment";

/** The largest declared reduction (0 to 1) and its label, or null. */
export function declaredArmourAmendment(carriers = []) {
  let best = null;
  for (const c of Array.from(carriers ?? [])) {
    if (!c || c.disabled) continue;
    if (c.type === "ability" && c.system?.active === false) continue;
    const raw = c.flags?.[SYSTEM_ID]?.[ARMOUR_AMENDMENT_FLAG];
    if (!raw || typeof raw !== "object") continue;
    const reduction = Math.min(1, Math.max(0, Number(raw.reduction) || 0));
    if (!reduction) continue;
    const label = String(raw.label ?? c.name ?? "").trim() || "Armour";
    if (!best || reduction > best.reduction) best = { reduction, label };
  }
  return best;
}

/** The amendment's damage after the reduction. */
export function amendedArmourDamage(damage, rule) {
  const d = Math.max(0, Math.trunc(Number(damage) || 0));
  if (!rule) return d;
  return Math.floor(d * (1 - rule.reduction));
}
