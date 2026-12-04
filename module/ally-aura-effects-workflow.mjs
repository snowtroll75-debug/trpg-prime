/**
 * Ally-aura effects, the Foundry half (3.634.0; F&F 3.0 block 4 R1). See
 * ally-aura-effects.mjs. The acting GM keeps every token's ally-aura
 * effects in step with where the tokens stand: after a move, a token
 * arriving or leaving, an aura source changing, and on the canvas loading.
 */
import { gmConnectionReady, gmConnectionSettled } from "./gm-connection.mjs";
import { isActingGM } from "./acting-gm.mjs";
import { ALLY_GRANT_FLAG, allyGrantDelta, allyGrantEffectData, doubledAllyGrantIds, wantedAllyGrants } from "./ally-aura-effects.mjs";

const SYSTEM_ID = "trg-prime";
let pending = null;
/** The statuses D33's two conditions read. */
const AURA_WATCHED_STATUSES = Object.freeze(["unconscious", "dying", "dead", "blinded", "invisible"]);

async function syncNow() {
  const { auraEmitters, tokenCentreFeet, tokenWidthFeet } = await import("./creature-aura-workflow.mjs");
  const tokens = Array.from(canvas?.tokens?.placeables ?? []).filter((t) => t.actor);
  // STATUSES RIDE ALONG (3.721.12, D33): an aura that holds only while its
  // source is conscious, or only for those who can see it.
  const statusesOf = (token) => Array.from(token?.actor?.statuses ?? []);
  const emitters = auraEmitters().filter((e) => (e.auras ?? []).some((a) => a.kind === "ally" && (a.allyEffect || a.enemyEffect)))
    .map((e) => ({ ...e, statuses: statusesOf(e.token) }));
  const subjects = tokens.map((t) => ({ id: t.id, centreFeet: tokenCentreFeet(t.document), widthFeet: tokenWidthFeet(t.document), disposition: t.document.disposition, statuses: statusesOf(t) }));
  const wanted = wantedAllyGrants({ subjects, emitters });
  for (const token of tokens) {
    const actor = token.actor;
    const existing = Array.from(actor.effects ?? []).filter((e) => e.getFlag?.(SYSTEM_ID, ALLY_GRANT_FLAG));
    const delta = allyGrantDelta(existing.map((e) => e.getFlag(SYSTEM_ID, ALLY_GRANT_FLAG)), wanted.get(token.id) ?? []);
    const lift = existing.filter((e) => delta.remove.includes(e.getFlag(SYSTEM_ID, ALLY_GRANT_FLAG))).map((e) => e.id);
    if (lift.length) await actor.deleteEmbeddedDocuments("ActiveEffect", lift);
    if (delta.add.length) await actor.createEmbeddedDocuments("ActiveEffect", delta.add.map((g) => allyGrantEffectData(g)));
    // A GRANT HELD TWICE IS HELD ONCE (3.721.2, R-0055): the doubles a world
    // collected before 3.721.1 are removed here, on every pass, so a scene
    // is put right as the GM opens it. Read again after the writes above.
    const doubled = doubledAllyGrantIds(Array.from(actor.effects ?? [])
      .filter((e) => e.getFlag?.(SYSTEM_ID, ALLY_GRANT_FLAG))
      .map((e) => ({ id: e.id, key: String(e.getFlag(SYSTEM_ID, ALLY_GRANT_FLAG)) })));
    if (doubled.length) await actor.deleteEmbeddedDocuments("ActiveEffect", doubled);
  }
}

/** Debounced: a move fires several hooks; one pass answers them all. */
function syncAllyAuraEffects() {
  if (!isActingGM() || !canvas?.ready) return;
  clearTimeout(pending);
  pending = setTimeout(() => { syncNow().catch((e) => console.error(`${SYSTEM_ID} | ally auras`, e)); }, 150);
}

export function registerAllyAuraEffectHooks() {
  // After the GM-connection election settles (3.686.2), so the first scene is not skipped.
  Hooks.on("canvasReady", () => {
    if (gmConnectionSettled()) syncAllyAuraEffects();
    else gmConnectionReady().then(() => syncAllyAuraEffects());
  });
  Hooks.on("updateToken", (doc, changed) => { if ("x" in changed || "y" in changed || "disposition" in changed || "width" in changed) syncAllyAuraEffects(); });
  Hooks.on("createToken", () => syncAllyAuraEffects());
  Hooks.on("deleteToken", () => syncAllyAuraEffects());
  for (const hook of ["createItem", "updateItem", "deleteItem"]) {
    Hooks.on(hook, (item) => { if (item?.parent?.documentName === "Actor") syncAllyAuraEffects(); });
  }
  // AN AURA SWITCHED ON OR OFF (3.669.0): the effect that carries the switch
  // arriving or leaving changes who is inside it.
  for (const hook of ["createActiveEffect", "deleteActiveEffect"]) {
    Hooks.on(hook, (effect) => { if (effect?.getFlag?.(SYSTEM_ID, "auraSwitch")) syncAllyAuraEffects(); });
  }
  // A SOURCE FALLING UNCONSCIOUS, OR A CREATURE BLINDED OR TURNED INVISIBLE
  // (3.721.12, D33): only when the canvas holds an aura that asks.
  for (const hook of ["createActiveEffect", "updateActiveEffect", "deleteActiveEffect"]) {
    Hooks.on(hook, (effect) => {
      const statuses = Array.from(effect?.statuses ?? []);
      if (!statuses.some((s) => AURA_WATCHED_STATUSES.includes(s))) return;
      syncAllyAuraEffects();
    });
  }
}
