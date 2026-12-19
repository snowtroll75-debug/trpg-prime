/**
 * WHO MAY BE CHOSEN AS A TARGET (3.721.86, R-0148). The rule alone, with no
 * Foundry in it, so it can be checked outside the game. The Foundry side —
 * reading tokens, conditions, combats and flags, and the hooks that keep a
 * user's targets honest — is combat/target-eligibility-workflow.mjs.
 *
 * Graham's brief, 19 December 2026 ("Awareness-Based Target Selection"): a
 * target list "must only include actors that satisfy at least one of the
 * following conditions: The acting character is aware of the target. The
 * target is an active participant in the current combat encounter. Either
 * condition is sufficient."
 *
 * AWARENESS IS WHAT THE CORE ALREADY HAS, MADE PER OBSERVER. TRG Prime's
 * detection states are conditions on the creature itself: Hidden ("your
 * location is known", so you are noticed), Concealed and Invisible (seen
 * badly, or not seen, but not necessarily unknown), and Undetected and
 * Unnoticed (Unnoticed includes Undetected) — the two that mean an observer
 * does not know where, or that, the creature is. They are global: nothing
 * recorded WHICH creature had found it. The brief anticipated exactly this
 * ("If the system does not currently distinguish between visibility and
 * awareness, identify this limitation and implement the smallest compatible
 * extension necessary"), and the extension is one list on the hidden
 * creature's token: the observers who have detected it anyway. No new
 * perception rule: who is in that list is the GM's call, made with the
 * checks the core already rolls (Seek, Sense, a failed Sneak).
 *
 * So, from one observer's side, a target is KNOWN when:
 *   - it is the observer itself;
 *   - it is not Undetected (nor Unnoticed, which includes it) — a Hidden,
 *     Concealed or Invisible creature is still one whose presence is known,
 *     and its existing flat checks and penalties are untouched;
 *   - the observer is in its "detected by" list;
 *   - it is on the observer's own side (both Friendly, or both Hostile):
 *     a Rogue who has Sneaked is Undetected by the enemy, not by the party
 *     who watched them go. A READING, put to Graham with the report.
 * and it is ELIGIBLE when it is known, or it is a combatant in an encounter
 * on its own scene (a hidden combatant counts only for the GM, so a target
 * list never names what the combat tracker hides).
 */

/** The conditions under which an observer does not know where the creature is. */
export const UNSEEN_CONDITIONS = Object.freeze(["undetected", "unnoticed"]);

/** The token flag (on the unseen creature's token): the observers who have detected it. */
export const DETECTED_BY_FLAG = "detectedBy";

/** Foundry's token dispositions, as numbers (CONST.TOKEN_DISPOSITIONS). */
const FRIENDLY = 1;
const HOSTILE = -1;

/**
 * Both on the same side of a fight: both Friendly, or both Hostile. Neutral
 * and Secret tokens have no side.
 */
export function sameSide(a, b) {
  const x = Number(a);
  const y = Number(b);
  return (x === FRIENDLY && y === FRIENDLY) || (x === HOSTILE && y === HOSTILE);
}

/** The "detected by" list as a clean array of keys. */
export function detectedByList(raw) {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.map((k) => String(k ?? "").trim()).filter(Boolean))];
}

/**
 * The rule.
 *
 * @param {object} facts
 * @param {boolean} facts.isSelf the target is the observer
 * @param {boolean} facts.targetUnseen the target is Undetected or Unnoticed
 * @param {string[]} [facts.detectedBy] the target's "detected by" list
 * @param {string} [facts.observerKey] the observer's key in such a list
 * @param {number} [facts.observerDisposition]
 * @param {number} [facts.targetDisposition]
 * @param {boolean} [facts.inCombat] a (visible) combatant in an encounter on its scene
 * @param {boolean} [facts.gmHiddenFromUser] the token is GM-hidden and the user is not a GM
 * @returns {{eligible: boolean, aware: boolean, why: string}}
 */
export function targetEligibility({
  isSelf = false, targetUnseen = false, detectedBy = [], observerKey = "",
  observerDisposition = 0, targetDisposition = 0, inCombat = false, gmHiddenFromUser = false
} = {}) {
  if (isSelf) return { eligible: true, aware: true, why: "self" };
  // FOUNDRY'S OWN SECRECY FIRST. A token the GM has hidden is not drawn for a
  // player at all; a list that named it would tell them what the canvas does not.
  if (gmHiddenFromUser) return { eligible: false, aware: false, why: "hidden by the GM" };
  let why = "";
  if (!targetUnseen) why = "aware";
  else if (observerKey && detectedByList(detectedBy).includes(String(observerKey))) why = "detected";
  else if (sameSide(observerDisposition, targetDisposition)) why = "ally";
  const aware = Boolean(why);
  if (aware) return { eligible: true, aware, why };
  if (inCombat) return { eligible: true, aware, why: "combat" };
  return { eligible: false, aware, why: "unaware" };
}

/** The world setting: a hostile NPC's token starts GM-hidden and Undetected. */
export const HOSTILE_NPCS_START_HIDDEN_SETTING = "hostileNpcsStartHidden";

/**
 * A NEW HOSTILE NPC STARTS HIDDEN (3.721.86, R-0148). Graham, 19 December
 * 2026: "all NPC actors that are added to the scene begin hidden by default"
 * — asked which hidden: "Both" (the GM's hide toggle and Undetected), and
 * "Hostile NPCs only". Not a token a workflow places mid-fight (a Codex
 * creature splitting or calling allies), which says so with `keepRevealed`.
 *
 * @param {{actorType: string, disposition: number, enabled: boolean, keepRevealed?: boolean}} facts
 */
export function startsHidden({ actorType = "", disposition = 0, enabled = true, keepRevealed = false } = {}) {
  return Boolean(enabled) && !keepRevealed && actorType === "npc" && Number(disposition) === HOSTILE;
}

/** The sentence for targets taken away because the actor does not know of them. */
export function droppedTargetsText(actorName, count) {
  const n = Math.max(0, Math.trunc(Number(count) || 0));
  if (!n) return "";
  return `${n === 1 ? "A target was" : `${n} targets were`} removed: ${actorName || "the acting character"} is not aware of ${n === 1 ? "it" : "them"} and ${n === 1 ? "it is" : "they are"} not in this combat.`;
}
