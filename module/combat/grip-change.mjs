/**
 * CHANGING GRIP — a Hand & a Half weapon moved between its one-handed and
 * two-handed grips while it stays in the hand.
 *
 * NEW at 3.721.4 (R-0057; Graham, 30 November 2026: "check the change grip
 * from core. This should enable a weapon to be changed from one-handed to
 * two handed … Is this actually working").
 *
 * It was not. Release (Chapter 4) reads "…or change grip from one-handed to
 * two-handed or vice versa", and its dialog offered "Release Hold / Change
 * Grip Only", which posted a card and changed nothing: the workflow's note
 * said "grip is already chosen per-attack for Hand & a Half weapons". That
 * was true until the grip moved onto the weapon (`system.twoHandedGrip`,
 * asked once at equip). From then on the only thing that wrote the grip was
 * the equip toggle, so changing it in a fight meant sheathing and drawing:
 * two Interacts, 2 AP and two provocations, for what the rule makes free.
 *
 * Pure: no Foundry. The dialog and the write are in action-workflow.mjs and
 * held-items-workflow.mjs.
 */
import { hasHandAndAHalfTrait } from "../held-items.mjs";

/** The held weapons whose grip can be changed: equipped, Hand & a Half. */
export function gripChangeCandidates(items = []) {
  return Array.from(items ?? []).filter((item) => item?.type === "weapon" && Boolean(item.system?.equipped) && hasHandAndAHalfTrait(item));
}

/** The grip a weapon would be in after a change: the other one. */
export function gripAfterChange(item) {
  return !item?.system?.twoHandedGrip;
}

/** The weapon as it would be after the change, for the hand budget to be asked about. */
export function asRegripped(item) {
  return { id: item.id, name: item.name, type: item.type, system: { ...item.system, twoHandedGrip: gripAfterChange(item) } };
}

/** "two-handed" or "one-handed". */
export function gripName(twoHanded) {
  return twoHanded ? "two-handed" : "one-handed";
}

/** What the change would do, in the words the dialog and the card use. */
export function gripChangeLabel(item) {
  return `${item?.name}: ${gripName(Boolean(item?.system?.twoHandedGrip))} → ${gripName(gripAfterChange(item))}`;
}
