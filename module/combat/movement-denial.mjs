/**
 * REACTIONS TO YOUR MOVEMENT, DENIED (3.721.58, S5; Dreams & Shadows Block 7c).
 *
 * Pure; no Foundry. Two rules the core had no words for:
 *
 *   Decoy Line (Critical), Unseen Angle: "the target cannot use reactions
 *   triggered by your movement" — every such reaction, from that one
 *   creature, against that one mover.
 *
 *   Decoy Line (Success): "The first reaction the target would use in
 *   response to your movement … is lost without effect" — offered as ever,
 *   and taking it spends the reaction and does nothing.
 *
 * THE SHAPE. An ActiveEffect on the REACTOR carries
 * `flags.trg-prime.movementReactionsDenied = { moverUuid, mode, label }`,
 * mode "all" or "first". The Attack of Opportunity offer reads it for the
 * provokes that are movement's (moving through reach, approaching, a
 * declared movement rule, entering reach); a manipulate action or a ranged
 * attack in reach is not movement and is untouched. "All" outranks "first".
 *
 * AND A MOVE THAT TRIGGERS NOTHING (Master of Misdirection: "This Step does
 * not trigger reactions"): an actor flag `nextMoveReactionsAvoided` (its
 * label), read and cleared by the next move, as a jump's is.
 */

const MOVEMENT_DENIAL_FLAG = "movementReactionsDenied";

/** The provokes that are movement's. */
const MOVEMENT_TRIGGERS = Object.freeze(["movement", "approach", "movementRule", "enterReach"]);

export const isMovementTrigger = (kind) => MOVEMENT_TRIGGERS.includes(String(kind ?? ""));

/** One declaration, or null when malformed. */
function normaliseDenial(raw) {
  if (!raw || typeof raw !== "object") return null;
  const moverUuid = String(raw.moverUuid ?? "").trim();
  const mode = raw.mode === "first" ? "first" : raw.mode === "all" ? "all" : "";
  if (!moverUuid || !mode) return null;
  return { moverUuid, mode, label: String(raw.label ?? "").trim() || "Reactions denied" };
}

/**
 * What this reactor's effects deny it against this mover: `{ mode, label,
 * effectId }`, "all" before "first", or null.
 *
 * @param {Array<{id?: string, disabled?: boolean, isSuppressed?: boolean, flags?: object}>} effects
 * @param {string} moverUuid
 */
export function denialAgainst(effects, moverUuid) {
  const mover = String(moverUuid ?? "");
  if (!mover) return null;
  let first = null;
  for (const effect of Array.isArray(effects) ? effects : Array.from(effects ?? [])) {
    if (!effect || effect.disabled || effect.isSuppressed) continue;
    const spec = normaliseDenial(effect.flags?.["trg-prime"]?.[MOVEMENT_DENIAL_FLAG]);
    if (!spec || spec.moverUuid !== mover) continue;
    const found = { mode: spec.mode, label: spec.label, effectId: String(effect.id ?? "") };
    if (spec.mode === "all") return found;
    first ??= found;
  }
  return first;
}

/**
 * The offer's reactors, sorted: those denied outright move to `blocked`
 * with the reason; those whose first reaction is lost stay, and are named
 * in `lost` by actor id.
 *
 * @param {Array<{actor: object, token?: object}>} reactors
 * @param {(actor: object) => ({mode: string, label: string, effectId: string}|null)} denialOf
 * @returns {{ reactors: object[], blocked: object[], lost: Record<string, {label: string, effectId: string}> }}
 */
export function sortDeniedReactors(reactors = [], denialOf = () => null) {
  const kept = [];
  const blocked = [];
  const lost = {};
  for (const r of reactors ?? []) {
    const denial = r?.actor ? denialOf(r.actor) : null;
    if (denial?.mode === "all") {
      blocked.push({ ...r, reason: `${denial.label}: it cannot react to this creature's movement` });
      continue;
    }
    if (denial?.mode === "first") lost[String(r.actor?.id ?? "")] = { label: denial.label, effectId: denial.effectId };
    kept.push(r);
  }
  return { reactors: kept, blocked, lost };
}

/** The card line when a first reaction is lost. */
export function lostReactionLine(reactorName, label) {
  return `<strong>${String(reactorName ?? "The reactor")}</strong> reacts — and the reaction is lost without effect (${String(label ?? "")}).`;
}
