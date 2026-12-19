/**
 * TARGET ELIGIBILITY, IN THE GAME (3.721.86, R-0148). The rule is
 * combat/target-eligibility.mjs; this file reads the facts it needs off
 * Foundry and keeps every target list and every user's targets to it.
 *
 *   tokenEligibility(actor, token)     the rule, for one token, from this actor's side
 *   eligibleTargetTokens(actor, list)  the tokens of a list this actor may pick
 *   dropIneligibleTargets(actor)       the user's targets this actor may not pick, untargeted
 *   withoutTargetGate(fn)              targets set by a picker that already decided
 *   registerTargetEligibilityHooks     T-key targeting refused; targets revalidated when
 *                                      combat, awareness or tokens change; the GM's
 *                                      "Detected by" button on an unseen creature's token;
 *                                      a hostile NPC placed on a scene starts GM-hidden
 *                                      and Undetected (the world setting, on by default)
 *
 * WHERE IT IS ASKED. Every attack and spell list is `promptTargetSelection`
 * (combat/targeting.mjs), which offers only eligible tokens and checks the
 * ticked ones again when the dialog is confirmed. Actions and item uses read
 * Foundry's own targets, set with T or a double right-click: the
 * `targetToken` hook refuses an ineligible one there, for the character the
 * user is acting as, and `resolveAction`, `rollAttack` and `castSpell` drop
 * any that slipped through before they read them. Areas are not touched: a
 * template catches whoever stands in it, seen or not.
 */

import { SYSTEM_ID } from "../content-packs.mjs";
import {
  DETECTED_BY_FLAG, HOSTILE_NPCS_START_HIDDEN_SETTING, UNSEEN_CONDITIONS, detectedByList,
  droppedTargetsText, startsHidden, targetEligibility
} from "./target-eligibility.mjs";

/** The key an observer is listed under in a "detected by" list: its own actor, token copies apart. */
function observerKey(actor) {
  return String(actor?.uuid ?? "");
}

/** The token this actor is acting through: one this user controls, else its first on the scene. */
function observerToken(actor) {
  if (!actor) return null;
  try {
    const mine = (globalThis.canvas?.tokens?.controlled ?? []).find((t) => t?.actor === actor);
    return mine ?? actor.getActiveTokens?.()?.[0] ?? null;
  } catch {
    return null;
  }
}

/** Whether a token's creature is Undetected or Unnoticed. */
function isUnseen(token) {
  const actor = token?.actor;
  if (!actor?.hasCondition) return false;
  return UNSEEN_CONDITIONS.some((id) => actor.hasCondition(id));
}

/**
 * A combatant in an encounter on its own scene — any of the world's
 * combats, started or still being set up, so one on another scene never
 * counts. A combatant the tracker hides counts only for the GM.
 */
function inRelevantCombat(token) {
  const doc = token?.document ?? token;
  const sceneId = doc?.parent?.id ?? null;
  if (!doc?.id || !sceneId) return false;
  const gm = Boolean(game.user?.isGM);
  for (const combat of game.combats ?? []) {
    if (combat.scene && combat.scene.id !== sceneId) continue;
    for (const c of combat.combatants ?? []) {
      if (c.tokenId === doc.id && (c.sceneId ?? combat.scene?.id) === sceneId && (gm || !c.hidden)) return true;
    }
  }
  return false;
}

/**
 * The rule for one token, from this actor's side.
 * @returns {{eligible: boolean, aware: boolean, why: string}}
 */
export function tokenEligibility(actor, token, { observer = undefined } = {}) {
  const doc = token?.document ?? token;
  if (!doc || !actor) return { eligible: true, aware: true, why: "no observer" };
  const own = observer === undefined ? observerToken(actor) : observer;
  const isSelf = token?.actor === actor || (own && own.id === (token?.id ?? doc.id));
  return targetEligibility({
    isSelf: Boolean(isSelf),
    targetUnseen: isUnseen(token),
    detectedBy: detectedByList(doc.getFlag?.(SYSTEM_ID, DETECTED_BY_FLAG)),
    observerKey: observerKey(actor),
    observerDisposition: own?.document?.disposition ?? actor.prototypeToken?.disposition ?? 0,
    targetDisposition: doc.disposition ?? 0,
    inCombat: inRelevantCombat(doc),
    gmHiddenFromUser: Boolean(doc.hidden) && !game.user?.isGM
  });
}

/** The tokens of a list this actor may choose. */
export function eligibleTargetTokens(actor, tokens = []) {
  const own = observerToken(actor);
  return Array.from(tokens ?? []).filter((t) => tokenEligibility(actor, t, { observer: own }).eligible);
}

/* ------------------------------------------------------------------ */
/* The user's own targets                                               */
/* ------------------------------------------------------------------ */

let gateSuspended = 0;

/** Run `fn` with the T-key gate off: a picker that has already decided sets the targets. */
export async function withoutTargetGate(fn) {
  gateSuspended += 1;
  try {
    return await fn();
  } finally {
    gateSuspended -= 1;
  }
}

function untarget(token) {
  try {
    token.setTarget(false, { user: game.user, releaseOthers: false });
  } catch (error) {
    console.warn("TRG Prime | could not untarget", error);
  }
}

/**
 * Untarget every one of this user's targets the actor may not pick, and say
 * so once. Asked before an action, attack or spell reads the targets, so an
 * old selection, or one made some other way, cannot carry an unknown
 * creature into it.
 * @returns {number} how many were removed
 */
export function dropIneligibleTargets(actor, { quiet = false } = {}) {
  if (!actor) return 0;
  const own = observerToken(actor);
  const drop = Array.from(game.user?.targets ?? []).filter((t) => !tokenEligibility(actor, t, { observer: own }).eligible);
  if (!drop.length) return 0;
  gateSuspended += 1;
  try {
    for (const t of drop) untarget(t);
  } finally {
    gateSuspended -= 1;
  }
  if (!quiet) ui.notifications?.warn?.(droppedTargetsText(actor.name, drop.length));
  return drop.length;
}

/**
 * Who this user is acting as, for targets set by hand: the one token they
 * control, else (a player) their own character. A GM controlling nothing, or
 * several tokens at once, is acting as nobody in particular, and nothing is
 * refused until an action names its actor.
 */
function actingActor() {
  const controlled = globalThis.canvas?.tokens?.controlled ?? [];
  if (controlled.length === 1) return controlled[0]?.actor ?? null;
  if (!controlled.length && !game.user?.isGM) return game.user?.character ?? null;
  return null;
}

let revalidateQueued = false;

/** Revalidate this user's targets once, after the current burst of changes. */
function queueRevalidation() {
  if (revalidateQueued) return;
  revalidateQueued = true;
  setTimeout(() => {
    revalidateQueued = false;
    const actor = actingActor();
    if (actor && (game.user?.targets?.size ?? 0)) dropIneligibleTargets(actor);
  }, 0);
}

/* ------------------------------------------------------------------ */
/* The GM's "Detected by"                                               */
/* ------------------------------------------------------------------ */

/**
 * The GM's record of who has found an unseen creature. Opened from its
 * token's HUD; lists every other token on the scene, ticked for those
 * already in the list.
 */
async function promptDetectedBy(token) {
  const doc = token?.document;
  if (!doc || !game.user?.isGM) return;
  const have = new Set(detectedByList(doc.getFlag(SYSTEM_ID, DETECTED_BY_FLAG)));
  const seen = new Set();
  const rows = [];
  for (const t of globalThis.canvas?.tokens?.placeables ?? []) {
    const a = t.actor;
    if (!a || t.id === token.id || a === token.actor) continue;
    const key = observerKey(a);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    rows.push(`<label style="display:flex;align-items:center;gap:8px;padding:2px 0">
      <input type="checkbox" name="observer" value="${foundry.utils.escapeHTML(key)}" ${have.has(key) ? "checked" : ""}>
      <span>${foundry.utils.escapeHTML(t.name)}</span></label>`);
  }
  const { DialogV2 } = foundry.applications.api;
  const picked = await DialogV2.wait({
    window: { title: `${token.name} — Detected by`, icon: "fa-solid fa-eye" },
    classes: ["trg-prime"],
    position: { width: 360 },
    content: `<div class="trg-prime trg-check-dialog"><p class="hint">${foundry.utils.escapeHTML(token.name)} is Undetected. Tick each creature that has detected it anyway (a Seek, a sense, a failed Sneak): they may target it. Cleared when it stops being Undetected.</p>${rows.join("") || "<p><em>No other tokens on this scene.</em></p>"}</div>`,
    buttons: [
      {
        action: "save", label: "Save", icon: "fa-solid fa-check", default: true,
        callback: (event, button) => Array.from(button.form?.querySelectorAll?.('input[name="observer"]:checked') ?? []).map((i) => i.value)
      },
      { action: "cancel", label: "Cancel", icon: "fa-solid fa-xmark" }
    ],
    rejectClose: false
  });
  if (!Array.isArray(picked)) return;
  // The observers not on this scene keep their place: this list shows only who is here.
  const kept = [...have].filter((k) => !seen.has(k));
  await doc.setFlag(SYSTEM_ID, DETECTED_BY_FLAG, [...kept, ...picked]);
}

/** The button, on the HUD of an unseen creature's token, for the GM only. */
function addDetectedByButton(hud, html) {
  try {
    if (!game.user?.isGM) return;
    const token = hud?.object;
    if (!token || !isUnseen(token)) return;
    const root = typeof html?.querySelector === "function" ? html : html?.[0];
    const column = root?.querySelector?.(".col.right") ?? root?.querySelector?.(".right");
    if (!column || column.querySelector(".trg-detected-by")) return;
    const count = detectedByList(token.document.getFlag(SYSTEM_ID, DETECTED_BY_FLAG)).length;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "control-icon trg-detected-by";
    button.dataset.tooltip = `Detected by… (${count})`;
    button.innerHTML = `<i class="fa-solid fa-eye"></i>`;
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      promptDetectedBy(token);
    });
    column.append(button);
  } catch (error) {
    console.warn("TRG Prime | could not add the Detected by button", error);
  }
}

/** A creature that is no longer unseen keeps no list: the next time it hides, the search starts again. */
async function clearDetectedByWhenSeen(actor) {
  if (!game.user?.isGM || !actor) return;
  const { isActingGM } = await import("../acting-gm.mjs");
  if (!isActingGM()) return;
  if (UNSEEN_CONDITIONS.some((id) => actor.hasCondition?.(id))) return;
  const tokens = actor.isToken ? [actor.token] : actor.getActiveTokens?.(false, true) ?? [];
  for (const doc of tokens) {
    if (doc?.getFlag?.(SYSTEM_ID, DETECTED_BY_FLAG)) await doc.unsetFlag(SYSTEM_ID, DETECTED_BY_FLAG);
  }
}

/** Whether an effect change could move a creature in or out of Undetected or Unnoticed. */
function touchesUnseen(effect, change = null) {
  const statuses = new Set([...(effect?.statuses ?? []), ...(change?.statuses ?? [])]);
  return UNSEEN_CONDITIONS.some((id) => statuses.has(id)) || change?.disabled !== undefined;
}

/** Whether a new token starts hidden: the setting, the actor's type, the token's own disposition. */
function newTokenStartsHidden(tokenDocument, options = {}) {
  let enabled = true;
  try { enabled = game.settings.get(SYSTEM_ID, HOSTILE_NPCS_START_HIDDEN_SETTING) !== false; } catch { /* not registered yet */ }
  return startsHidden({
    actorType: tokenDocument?.actor?.type ?? "",
    disposition: tokenDocument?.disposition ?? tokenDocument?._source?.disposition ?? 0,
    enabled,
    keepRevealed: Boolean(options?.trgKeepRevealed)
  });
}

export function registerTargetEligibilityHooks() {
  game.settings.register(SYSTEM_ID, HOSTILE_NPCS_START_HIDDEN_SETTING, {
    name: "Hostile NPCs start hidden",
    hint: "A hostile NPC's token placed on a scene starts hidden from players (the GM's hide toggle) and Undetected, so characters are not aware of it until it is revealed and detected, or joins combat.",
    scope: "world",
    config: true,
    type: Boolean,
    default: true
  });

  // A NEW HOSTILE NPC STARTS HIDDEN — the GM's toggle on the token as it is
  // made, on whichever client places it…
  Hooks.on("preCreateToken", (tokenDocument, data, options) => {
    try {
      if (newTokenStartsHidden(tokenDocument, options)) tokenDocument.updateSource({ hidden: true });
    } catch (error) {
      console.warn("TRG Prime | could not hide a new NPC token", error);
    }
  });
  // …and Undetected once it exists, written by the client that placed it.
  Hooks.on("createToken", async (tokenDocument, options, userId) => {
    if (userId !== game.user?.id || !newTokenStartsHidden(tokenDocument, options)) return;
    const actor = tokenDocument.actor;
    if (!actor?.isOwner || actor.hasCondition?.("undetected")) return;
    try {
      await actor.toggleStatusEffect("undetected", { active: true });
    } catch (error) {
      console.warn("TRG Prime | could not make a new NPC Undetected", error);
    }
  });

  // T-KEY TARGETING, FOR WHOEVER THE USER IS ACTING AS.
  Hooks.on("targetToken", (user, token, targeted) => {
    if (!targeted || gateSuspended || user?.id !== game.user?.id) return;
    const actor = actingActor();
    if (!actor) return;
    if (tokenEligibility(actor, token).eligible) return;
    gateSuspended += 1;
    try { untarget(token); } finally { gateSuspended -= 1; }
    ui.notifications?.warn?.(`${actor.name} is not aware of that creature, and it is not in this combat.`);
  });

  // THE CIRCUMSTANCES CHANGED: combat began or ended, a combatant came or
  // went (or was hidden), a creature was found or stopped being unseen, a
  // token came or went. This user's own targets are checked once.
  for (const hook of ["deleteCombat", "deleteCombatant", "updateCombatant", "deleteToken"]) {
    Hooks.on(hook, () => queueRevalidation());
  }
  Hooks.on("updateToken", (doc, change) => {
    if (foundry.utils.hasProperty(change, `flags.${SYSTEM_ID}`) || "disposition" in (change ?? {}) || "hidden" in (change ?? {})) queueRevalidation();
  });
  for (const hook of ["createActiveEffect", "deleteActiveEffect", "updateActiveEffect"]) {
    Hooks.on(hook, (effect, change) => {
      if (!touchesUnseen(effect, hook === "updateActiveEffect" ? change : null)) return;
      queueRevalidation();
      const actor = effect?.parent;
      if (hook !== "createActiveEffect" && actor?.documentName === "Actor") clearDetectedByWhenSeen(actor);
    });
  }

  Hooks.on("renderTokenHUD", (hud, html) => addDetectedByButton(hud, html));
}
