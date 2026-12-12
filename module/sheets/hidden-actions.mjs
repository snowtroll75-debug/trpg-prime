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

const HIDDEN_ACTIONS_FLAG = "hiddenActions";

/*
 * HIDDEN UNTIL CHOSEN (3.721.45; Graham, 12 December 2026: "any basic action
 * that involves firearms should be hidden by default and only show if the
 * character selects it to"). A basic action can be registered with
 * `hiddenByDefault: true` (Echoes of Steel's firearm actions). Such an action
 * is off every sheet until that character shows it, and the choice is kept
 * in a second list, `flags["trg-prime"].shownActions`, so the default can
 * never be confused with a choice the player made.
 */
export const SHOWN_ACTIONS_FLAG = "shownActions";

function keysOf(actor, flag) {
  const raw = actor?.flags?.["trg-prime"]?.[flag];
  return Array.isArray(raw) ? [...new Set(raw.map((k) => String(k ?? "").trim()).filter(Boolean))] : [];
}

/** The hidden keys on this actor, cleaned. */
export function hiddenActionKeys(actor) {
  return keysOf(actor, HIDDEN_ACTIONS_FLAG);
}

/** The hidden-by-default keys this actor has chosen to show, cleaned. */
export function shownActionKeys(actor) {
  return keysOf(actor, SHOWN_ACTIONS_FLAG);
}

/**
 * Whether this action is off this character's sheet.
 *
 * @param {{key: string, hiddenByDefault?: boolean}} action
 * @param {Set<string>} hidden the character's hidden keys
 * @param {Set<string>} shown the character's shown keys
 */
export function isActionHidden(action, hidden, shown) {
  const key = String(action?.key ?? "");
  return action?.hiddenByDefault === true ? !shown.has(key) : hidden.has(key);
}

/** The flag a toggle of this action writes: shown for a hidden-by-default action, hidden otherwise. */
export function toggleFlagFor(action) {
  return action?.hiddenByDefault === true ? SHOWN_ACTIONS_FLAG : HIDDEN_ACTIONS_FLAG;
}

/** The list with this key hidden if it was shown, shown if it was hidden. */
export function toggledHiddenActions(keys = [], key = "") {
  const k = String(key ?? "").trim();
  const list = [...new Set((keys ?? []).map(String))];
  if (!k) return list;
  return list.includes(k) ? list.filter((x) => x !== k) : [...list, k];
}

/**
 * AN ACTION OFFERED ONLY WHERE IT CAN BE TAKEN (3.721.46; Dreams & Shadows
 * Block 2a, D9): a registered action may carry `shownWhen(actor)`, and is left
 * off the Actions tab and the skill chooser while it answers false — Test the
 * Dream outside a Dreamscape. Not hidden by the player, so not counted or
 * offered in Choose actions. A predicate that throws shows the action.
 */
export function actionShownFor(action, actor) {
  if (typeof action?.shownWhen !== "function") return true;
  try {
    return action.shownWhen(actor) !== false;
  } catch (err) {
    console.warn("TRG Prime | an action's shownWhen failed", err);
    return true;
  }
}
