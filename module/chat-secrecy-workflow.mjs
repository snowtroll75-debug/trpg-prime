/**
 * THE CHAT KEEPS THE GM'S SECRETS (3.721.88, R-0150). The rule is
 * chat-secrecy.mjs; this file applies it.
 *
 *   registerChatSecrecyHooks   a hidden creature's own message is whispered to
 *                              the GMs as it is created; on a player's screen,
 *                              any message naming a hidden creature names
 *                              "an unseen creature" and shows no picture of it
 *
 * Graham, 19 December 2026: "I need the chat log to not show any information
 * to players involving actors that are hidden to them."
 *
 * THE GM SEES EVERYTHING, as before. Only a player's client redacts, and only
 * what is hidden from that player: a token the GM has hidden, or a combatant
 * the tracker hides. Revealing a token re-draws the recent chat, so its name
 * comes back on cards that mentioned it; what it said while hidden stays the
 * GM's.
 */

import { namesToHide, redactNames, whisperToGM } from "./chat-secrecy.mjs";

/** A combatant the combat tracker hides from players, by token. */
function hiddenCombatantTokenIds(sceneId) {
  const ids = new Set();
  for (const combat of game.combats ?? []) {
    for (const c of combat.combatants ?? []) {
      if (c.hidden && c.tokenId && (!sceneId || (c.sceneId ?? combat.scene?.id) === sceneId)) ids.add(c.tokenId);
    }
  }
  return ids;
}

/** Whether players are kept from seeing this token. */
function hiddenFromPlayers(doc, combatantIds = null) {
  if (!doc) return false;
  if (doc.hidden) return true;
  return (combatantIds ?? hiddenCombatantTokenIds(doc.parent?.id)).has(doc.id);
}

/**
 * Whether a message's speaker is hidden from players: its token, or — for a
 * speaker named by actor alone — a linked actor every one of whose tokens on
 * the scene is hidden. An actor with no token on the scene is not hidden.
 */
function speakerHidden(speaker = {}) {
  const scene = game.scenes?.get?.(speaker.scene) ?? globalThis.canvas?.scene ?? null;
  if (speaker.token) {
    const doc = scene?.tokens?.get?.(speaker.token) ?? null;
    if (doc) return hiddenFromPlayers(doc);
  }
  if (speaker.actor && scene) {
    const docs = Array.from(scene.tokens ?? []).filter((t) => t.actorLink && t.actorId === speaker.actor);
    if (docs.length) {
      const combatantIds = hiddenCombatantTokenIds(scene.id);
      return docs.every((d) => hiddenFromPlayers(d, combatantIds));
    }
  }
  return false;
}

/** The names and pictures a player may and may not see, from the scenes a message concerns. */
function secretsFor(message) {
  const scenes = new Set([game.scenes?.get?.(message?.speaker?.scene), globalThis.canvas?.scene].filter(Boolean));
  const hiddenNames = [];
  const visibleNames = [];
  const hiddenImgs = new Set();
  const visibleImgs = new Set();
  for (const scene of scenes) {
    const combatantIds = hiddenCombatantTokenIds(scene.id);
    for (const doc of scene.tokens ?? []) {
      const names = [doc.name, doc.actor?.name].filter(Boolean);
      const imgs = [doc.texture?.src, doc.actor?.img].filter(Boolean);
      if (hiddenFromPlayers(doc, combatantIds)) {
        hiddenNames.push(...names);
        for (const i of imgs) hiddenImgs.add(i);
      } else {
        visibleNames.push(...names);
        for (const i of imgs) visibleImgs.add(i);
      }
    }
  }
  return {
    names: namesToHide(hiddenNames, visibleNames),
    imgs: new Set([...hiddenImgs].filter((i) => !visibleImgs.has(i)))
  };
}

const REDACTED_ATTRIBUTES = ["title", "alt", "aria-label", "data-tooltip"];

/** Redact one rendered message for a player: names in its text and attributes, pictures removed. */
function redactRendered(message, html) {
  const root = typeof html?.querySelectorAll === "function" ? html : html?.[0];
  if (!root) return;
  const { names, imgs } = secretsFor(message);
  if (names.length) {
    const walker = document.createTreeWalker(root, globalThis.NodeFilter?.SHOW_TEXT ?? 4);
    const nodes = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n);
    for (const node of nodes) {
      const out = redactNames(node.nodeValue, names);
      if (out !== null) node.nodeValue = out;
    }
    for (const el of root.querySelectorAll("*")) {
      for (const attr of REDACTED_ATTRIBUTES) {
        const v = el.getAttribute?.(attr);
        const out = v ? redactNames(v, names) : null;
        if (out !== null) el.setAttribute(attr, out);
      }
    }
  }
  if (imgs.size) {
    for (const img of root.querySelectorAll("img")) {
      const src = img.getAttribute("src") ?? "";
      if (imgs.has(src) || [...imgs].some((i) => src.endsWith(i))) img.remove();
    }
  }
}

let redrawQueued = false;

/** Re-draw the recent chat on this player's screen, once, when what is hidden changes. */
function queueRedraw() {
  if (game.user?.isGM || redrawQueued) return;
  redrawQueued = true;
  setTimeout(() => {
    redrawQueued = false;
    for (const message of game.messages?.contents?.slice(-100) ?? []) {
      try { ui.chat?.updateMessage?.(message, false); } catch { /* not in the log */ }
    }
  }, 50);
}

export function registerChatSecrecyHooks() {
  // A HIDDEN CREATURE'S OWN MESSAGE goes to the GMs only, as it is created —
  // on the creating client, so the text never reaches a player's.
  Hooks.on("preCreateChatMessage", (message) => {
    try {
      if (!whisperToGM({ speakerHidden: speakerHidden(message.speaker ?? {}), whisper: message.whisper, authorIsGM: Boolean(game.user?.isGM) })) return;
      const gms = (game.users ?? []).filter((u) => u.isGM).map((u) => u.id);
      if (gms.length) message.updateSource({ whisper: gms });
    } catch (error) {
      console.warn("TRG Prime | could not keep a hidden creature's message to the GM", error);
    }
  });

  // ON A PLAYER'S SCREEN, a message that names a hidden creature does not.
  Hooks.on("renderChatMessageHTML", (message, html) => {
    if (game.user?.isGM) return;
    try {
      redactRendered(message, html);
    } catch (error) {
      console.warn("TRG Prime | could not redact a chat message", error);
    }
  });

  // A token revealed or hidden, or a combatant hidden or shown: the recent
  // chat is drawn again, so a revealed creature's name comes back.
  Hooks.on("updateToken", (doc, change) => { if ("hidden" in (change ?? {})) queueRedraw(); });
  Hooks.on("updateCombatant", (c, change) => { if ("hidden" in (change ?? {})) queueRedraw(); });
}
