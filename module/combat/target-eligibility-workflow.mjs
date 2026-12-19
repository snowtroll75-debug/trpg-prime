/**
 * TARGET ELIGIBILITY, IN THE GAME (3.721.86, R-0148). The rule is
 * combat/target-eligibility.mjs; this file reads the facts it needs off
 * Foundry and keeps every target list and every user's targets to it.
 *
 *   tokenEligibility(actor, token)     the rule, for one token, from this actor's side
 *   eligibleTargetTokens(actor, list)  the tokens of a list this actor may pick
 *   registerTargetEligibilityHooks     the GM's "Detected by" button on an unseen creature's
 *                                      token, the list cleared when it is seen again; a
 *                                      hostile NPC placed on a scene starts GM-hidden and
 *                                      Undetected (the world setting, on by default)
 *
 * WHERE IT IS ASKED: THE LIST, AND ONLY THE LIST. Every attack and spell list
 * is `promptTargetSelection` (combat/targeting.mjs), which offers only
 * eligible tokens and checks the ticked ones again when it is confirmed.
 * TARGETING BY HAND IS NOT TOUCHED (Graham, 19 December 2026: "Targeting
 * manually (using shift T) should be unaffected"): a token targeted with T is
 * neither refused nor taken away, and an action that reads Foundry's own
 * targets reads what the user chose. Areas are not touched either: a template
 * catches whoever stands in it, seen or not.
 */

import { SYSTEM_ID } from "../content-packs.mjs";
import {
  DETECTED_BY_FLAG, HOSTILE_NPCS_START_HIDDEN_SETTING, UNSEEN_CONDITIONS, detectedByList,
  startsHidden, targetEligibility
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
 * ON THE COMBAT TRACKER (Graham, 19 December 2026: "A character should be
 * able to target an Actor from the dropdown if that actor is on the combat
 * tracker"). A combatant of any of the world's encounters, started or still
 * being set up, that is not tied to another scene: this token's own
 * combatant, or — for a linked character, where the actor IS the creature —
 * a combatant of the same actor. An unlinked token is its own creature and
 * counts only by its own combatant. A combatant the tracker hides counts only
 * for the GM, who is the only one shown it.
 */
function inRelevantCombat(token) {
  const doc = token?.document ?? token;
  const sceneId = doc?.parent?.id ?? null;
  if (!doc?.id || !sceneId) return false;
  const gm = Boolean(game.user?.isGM);
  const linkedActorId = doc.actorLink ? doc.actorId : null;
  for (const combat of game.combats ?? []) {
    if (combat.scene && combat.scene.id !== sceneId) continue;
    for (const c of combat.combatants ?? []) {
      if (!gm && c.hidden) continue;
      if (c.tokenId === doc.id && (c.sceneId ?? combat.scene?.id) === sceneId) return true;
      if (linkedActorId && c.actorId === linkedActorId) return true;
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

  // THE LIST IS CLEARED WHEN THE CREATURE IS SEEN AGAIN: no Undetected, no
  // record of who found it, so the next time it hides the search starts over.
  for (const hook of ["deleteActiveEffect", "updateActiveEffect"]) {
    Hooks.on(hook, (effect, change) => {
      if (!touchesUnseen(effect, hook === "updateActiveEffect" ? change : null)) return;
      const actor = effect?.parent;
      if (actor?.documentName === "Actor") clearDetectedByWhenSeen(actor);
    });
  }

  Hooks.on("renderTokenHUD", (hud, html) => addDetectedByButton(hud, html));
}
