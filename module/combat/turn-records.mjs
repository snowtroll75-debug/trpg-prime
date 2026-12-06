/**
 * turn-records — clearing what a creature records about its own turn.
 *
 * NEW at 3.622.1 (the 3.622.0 drive's F4 and F6; Graham's R4 and R6 of
 * 5 October 2026, "your recommendation").
 *
 * AN UNLINKED TOKEN CANNOT UNSET WHAT IT INHERITS (F4). Its actor is its base
 * actor's data with the token's delta laid over it, and `unsetFlag` writes a
 * deletion into the DELTA — which removes the delta's own copy and leaves the
 * base actor's showing through. Ten world actors carried a per-turn trait
 * record written out of combat before 3.622.0 (one read `actions: 50`), and
 * every unlinked copy of such an actor kept it for ever: the start of each
 * turn "cleared" it and it was still there, so a Word spell was refused on
 * every turn. The cure is to overwrite, not delete, when a deletion leaves a
 * live value behind.
 *
 * THE MULTIPLE ATTACK PENALTY OUTLIVED THE FIGHT (F6). The counter was reset
 * only at the start of a combat turn, so the last turn's attacks were still
 * counted against the first attack after the combat ended. The end of a
 * combat now clears it, and the trait record with it.
 */

import { emptyTraitUsage } from "../traits.mjs";
import { isActingGM } from "../acting-gm.mjs";

const SYSTEM_ID = "trg-prime";
const ATTACK_COUNT_FLAG = "attackCount";
const TRAIT_USAGE_FLAG = "traitUsage";

/** Whether a per-turn trait record is as good as empty. */
export function traitUsageIsClear(record) {
  if (!record || typeof record !== "object") return true;
  return Object.entries(record).every(([, v]) => !v);
}

/** Whether an attack count is as good as zero. */
export function attackCountIsClear(value) {
  return !(Number(value) > 0);
}

/**
 * Clears one flag, overwriting with `empty` when the deletion leaves an
 * inherited value showing (an unlinked token over a base actor that holds
 * one). A record already clear costs no write.
 */
async function clearFlag(actor, key, isClear, empty) {
  if (!actor?.getFlag) return;
  if (isClear(actor.getFlag(SYSTEM_ID, key))) return;
  await actor.unsetFlag(SYSTEM_ID, key);
  if (!isClear(actor.getFlag(SYSTEM_ID, key))) await actor.setFlag(SYSTEM_ID, key, empty);
}

/** The per-turn trait record (Open, Flourish, Defence, Teleportation, Word). */
export async function clearTraitUsageRecord(actor) {
  await clearFlag(actor, TRAIT_USAGE_FLAG, traitUsageIsClear, emptyTraitUsage());
}

/** Whether a trait record holds no Flourish. */
function flourishIsClear(record) {
  return !(Number(record?.flourish) > 0);
}

/** A trait record with its Flourish cleared and everything else as it was. */
function withoutFlourish(record) {
  return { ...(record && typeof record === "object" ? record : {}), flourish: 0 };
}

/**
 * FLOURISH IS ONCE A TURN, WHOEVER'S TURN IT IS (3.721.23, R-0076). Graham,
 * 6 December 2026: "An action with the flourish trait can only be used once
 * per turn. Therefore if it is used at any point during a turn, it should
 * always be available again for the following turn." The record was cleared
 * only as its owner's turn began, so a Flourish used on your own turn refused
 * a Flourish reaction on every other creature's turn that round (found live
 * with Echoes of Steel 0.12.0: Drunken Footwork after Pitfighter's Precision).
 * Called as ANY turn of the combat starts, for every creature in it. Only the
 * Flourish count is cleared: Open, Defence, Teleportation, Word and the
 * attack count are the creature's own turn's, and stay until it comes round.
 */
export async function clearFlourishRecords(combat) {
  for (const actor of combatActors(combat)) {
    const record = actor.getFlag?.(SYSTEM_ID, TRAIT_USAGE_FLAG);
    if (flourishIsClear(record)) continue;
    await actor.setFlag(SYSTEM_ID, TRAIT_USAGE_FLAG, withoutFlourish(record));
  }
}

/** The multiple attack penalty's counter. */
export async function clearAttackCount(actor) {
  await clearFlag(actor, ATTACK_COUNT_FLAG, attackCountIsClear, 0);
}

/*
 * THE MULTIPLE ATTACK PENALTY IS A COMBAT RULE (3.666.0; Graham's ruling of
 * 21 October 2026, "Combat only"). Out of combat no turn ever starts, so the
 * counter was never reset: in the 3.665.0 live test a Shove took no penalty,
 * the Trip after it -5 and the next Shove -10, and the ladder would have
 * climbed for ever. So an actor's attacks count, and are penalised, only
 * while it is a combatant in a combat that has started. Every reader and
 * writer of the counter goes through these two.
 */

/**
 * Is this actor a combatant in a started combat? Matched by the document
 * itself or its uuid, so an unlinked token's actor is its own combatant.
 *
 * @param {Actor} actor
 * @param {Iterable<Combat>} combats defaults to every combat in the world
 */
export function attacksCount(actor, combats = globalThis.game?.combats) {
  if (!actor) return false;
  for (const combat of Array.from(combats ?? [])) {
    if (!combat?.started) continue;
    for (const combatant of Array.from(combat.combatants ?? [])) {
      const a = combatant?.actor;
      if (a && (a === actor || (a.uuid && a.uuid === actor.uuid))) return true;
    }
  }
  return false;
}

/** The attack count the penalty is read from: 0 outside combat. */
export function attackCountOf(actor, combats) {
  if (!attacksCount(actor, combats)) return 0;
  return Math.max(0, Math.floor(Number(actor?.getFlag?.(SYSTEM_ID, ATTACK_COUNT_FLAG) ?? 0) || 0));
}

/** Record the attack count — only in combat; outside it nothing counts. */
export async function setAttackCount(actor, value, combats) {
  if (!attacksCount(actor, combats)) return false;
  await actor.setFlag(SYSTEM_ID, ATTACK_COUNT_FLAG, Math.max(0, Math.floor(Number(value) || 0)));
  return true;
}

/**
 * THE OPENING FLAT-FOOTED (3.622.2; the 3.622.1 drive's F3, Graham's R3).
 * A combatant is flat-footed until its first turn; one whose first turn never
 * came — the combat was ended first — kept it for good. The ids of the
 * stamped effects, by the stamp, never by status: a Flat-Footed from
 * anything else (a condition, a spell) is not the combat's to take away.
 */
function openingFlatFootedIds(effects = [], systemId = SYSTEM_ID) {
  return Array.from(effects ?? [])
    .filter((e) => e?.flags?.[systemId]?.initialFlatFooted === true)
    .map((e) => e.id);
}

/** Removes the combat's opening Flat-Footed from one creature. */
async function clearOpeningFlatFooted(actor) {
  const ids = openingFlatFootedIds(actor?.effects ?? []);
  if (ids.length) await actor.deleteEmbeddedDocuments("ActiveEffect", ids);
}

/**
 * The creatures of a combat that has just ended, once each. A combatant whose
 * token has gone has no actor to clear.
 */
function combatActors(combat) {
  const seen = new Set();
  const out = [];
  for (const combatant of combat?.combatants ?? []) {
    const actor = combatant?.actor ?? null;
    if (!actor || seen.has(actor.uuid)) continue;
    seen.add(actor.uuid);
    out.push(actor);
  }
  return out;
}

/**
 * The end of a combat clears its per-turn records (F6). The acting GM only
 * (3.685.2): `deleteCombat` fires on every client, and with two GMs connected
 * an `isGM` guard ran the clearing twice, both deleting the same opening
 * Flat-Footed effects. See acting-gm.mjs.
 */
export function registerTurnRecordHooks() {
  Hooks.on("deleteCombat", async (combat) => {
    if (!isActingGM()) return;
    for (const actor of combatActors(combat)) {
      try {
        await clearAttackCount(actor);
        await clearTraitUsageRecord(actor);
        await clearOpeningFlatFooted(actor);
      } catch (error) {
        console.error(`TRG Prime | ${actor.name}: the combat's turn records could not be cleared`, error);
      }
    }
  });
}
