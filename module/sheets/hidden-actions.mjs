/**
 * THE BASIC ACTIONS A CHARACTER HAS HIDDEN (3.721.44). Pure; no Foundry.
 *
 * Graham's to-do, 12 December 2026: "A number of actions that have been
 * added from here apply only to firearms users. I need an option on here to
 * hide certain actions so that characters that do not need them, do not have
 * their sheets clogged up."
 *
 * Stored on the actor as `flags["trg-prime"].hiddenActions`, a list of action
 * keys. Hiding is display only: the action keeps working wherever else it is
 * offered, and a key the system no longer has is harmless.
 */

export const HIDDEN_ACTIONS_FLAG = "hiddenActions";

/** The hidden keys on this actor, cleaned. */
export function hiddenActionKeys(actor) {
  const raw = actor?.flags?.["trg-prime"]?.[HIDDEN_ACTIONS_FLAG];
  return Array.isArray(raw) ? [...new Set(raw.map((k) => String(k ?? "").trim()).filter(Boolean))] : [];
}

/** The list with this key hidden if it was shown, shown if it was hidden. */
export function toggledHiddenActions(keys = [], key = "") {
  const k = String(key ?? "").trim();
  const list = [...new Set((keys ?? []).map(String))];
  if (!k) return list;
  return list.includes(k) ? list.filter((x) => x !== k) : [...list, k];
}
