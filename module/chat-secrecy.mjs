/**
 * WHAT THE CHAT MAY SAY ABOUT A HIDDEN CREATURE (3.721.88, R-0150). The rule
 * alone, with no Foundry in it; the hooks are chat-secrecy-workflow.mjs.
 *
 * Graham, 19 December 2026, after hostile NPCs began to start hidden: "This
 * is working but the chat log still gives the game away. So I need the chat
 * log to not show any information to players involving actors that are
 * hidden to them."
 *
 * HIDDEN TO A PLAYER means what Foundry already hides from them: a token the
 * GM has hidden (its hide toggle), or a combatant the combat tracker hides.
 * Two kinds of message involve one:
 *   - one it SPEAKS (its own attack, spell, roll or condition card). That is
 *     made a whisper to the GMs as it is created, so its text never reaches a
 *     player's client at all.
 *   - one that only MENTIONS it (a player's Fireball naming who it caught).
 *     The player keeps their own card; on a player's screen the hidden
 *     creature's name reads "an unseen creature" and its picture is removed.
 */

/** What a hidden creature is called on a player's screen. */
export const UNSEEN_NAME = "an unseen creature";

/** The speaker line of a message a player may still see from a hidden speaker. */
export const UNSEEN_SPEAKER = "Unseen creature";

/**
 * Whether a new message should be whispered to the GMs: its speaker is
 * hidden from players and the message is not already private.
 *
 * @param {{speakerHidden: boolean, whisper?: string[], authorIsGM?: boolean}} facts
 */
export function whisperToGM({ speakerHidden = false, whisper = [], authorIsGM = true } = {}) {
  if (!speakerHidden || !authorIsGM) return false;
  return !(Array.isArray(whisper) && whisper.length);
}

/**
 * The names a player's screen must not show: every hidden creature's name
 * that no visible creature shares (two goblins, one hidden: "Goblin" still
 * names the one they can see). Longest first, so "Goblin Boss" is replaced
 * before "Goblin".
 *
 * @param {string[]} hiddenNames
 * @param {string[]} visibleNames
 */
export function namesToHide(hiddenNames = [], visibleNames = []) {
  const shown = new Set(visibleNames.map((n) => String(n ?? "").trim().toLowerCase()).filter(Boolean));
  const out = new Set();
  for (const raw of hiddenNames) {
    const n = String(raw ?? "").trim();
    if (n.length < 2 || shown.has(n.toLowerCase())) continue;
    out.add(n);
  }
  return [...out].sort((a, b) => b.length - a.length);
}

const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * A piece of text with each hidden name replaced, as a whole word. Null when
 * nothing in it changes, so a caller can skip untouched text.
 */
export function redactNames(text, names = [], replacement = UNSEEN_NAME) {
  const src = String(text ?? "");
  if (!src || !names.length) return null;
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}_])(?:${names.map(escapeRegExp).join("|")})(?![\\p{L}\\p{N}_])`, "giu");
  const out = src.replace(pattern, replacement);
  return out === src ? null : out;
}
