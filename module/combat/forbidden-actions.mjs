/**
 * ACTIONS A CREATURE MAY NOT TAKE, BY DECLARATION (3.721.16; Echoes of
 * Steel's Ironwall Stance and Valor Stance, seam D54, approved by Graham on
 * 4 December 2026: "Go ahead").
 *
 *   Ironwall Stance: "You may not take the Stride or Tumble actions while in
 *   this stance."
 *   Valor Stance: "you cannot take either the Full Defence or Tumble
 *   (Acrobatics) actions whilst in this stance."
 *
 * On an applied effect or an active ability (a stance's own effect):
 *
 *   flags.trg-prime.forbiddenActions = { actions: ["stride", "tumble"], label }
 *
 * The named action keys are refused with the label named, before anything is
 * spent. A Stride is also the default move: a token moved by drag with no
 * other movement action armed is a Stride, and is refused the same way.
 *
 * Pure.
 */
const SYSTEM_ID = "trg-prime";
export const FORBIDDEN_ACTIONS_FLAG = "forbiddenActions";
const norm = (v) => String(v ?? "").trim().toLowerCase();

/** Every forbidden action key, with the label that forbids it. */
export function declaredForbiddenActions(carriers = []) {
  const out = new Map();
  for (const c of Array.from(carriers ?? [])) {
    if (!c || c.disabled) continue;
    if (c.type === "ability" && c.system?.active === false) continue;
    const raw = c.flags?.[SYSTEM_ID]?.[FORBIDDEN_ACTIONS_FLAG];
    if (!raw || typeof raw !== "object") continue;
    const label = String(raw.label ?? c.name ?? "").trim() || "An effect";
    for (const a of Array.isArray(raw.actions) ? raw.actions : []) {
      const key = norm(a);
      if (key && !out.has(key)) out.set(key, label);
    }
  }
  return out;
}

/** Why this action key is refused, or "". */
export function forbiddenActionReason(forbidden, actionKey) {
  const label = forbidden?.get?.(norm(actionKey));
  return label ? `${label} forbids it` : "";
}
