/**
 * fresh-token-batch — the first batch written to a newly placed unlinked
 * token is made one row first (3.721.1, R-0054).
 *
 * WHAT WAS SEEN (Graham's "Test" world, Foundry 14.367, 28 November 2026).
 * A newly placed unlinked token has no changes of its own stored on the
 * server. One item or effect created on its actor brings them into being.
 * TWO OR MORE CREATED IN ONE CALL DO NOT: the client that made them shows
 * them, the server then reports no stored changes for the token at all, and
 * after a reload the token shows none of them — until the next change of
 * any kind to that token's actor, which brings every one of them back.
 * Deleting two or more of the base actor's items in one call does the same.
 * Updates, in a batch or alone, are not affected, and neither is a token
 * that already holds a change of its own. No TRG Prime code writes to the
 * token in that window; it is the platform's own handling.
 *
 * WHERE THE SYSTEM MET IT. The ally-aura pass gives a token every aura
 * effect it is owed in one call. An Archangel, a Virtue and a Guardian
 * placed together each received two; after a reload each was given the two
 * again; and after 1 point of damage the Guardian held four. See
 * `unlinked-token-batch-create-finding.md`.
 *
 * THE GUARD. Asked for by Graham ("Your recommendation please", the one
 * guard in the core). `TRGItem` and `TRGActiveEffect` route their batch
 * creates and deletes through here. When the parent is an unlinked token's
 * actor whose token holds no change of its own, the rows are sent ONE AT A
 * TIME until the token holds one, and the rest go together as before.
 * Everything else is passed straight through, untouched.
 *
 * AT THE DOCUMENT CLASS, not on the actor: `actor.createEmbeddedDocuments`
 * and `actor.deleteEmbeddedDocuments` call the system's own Item and
 * ActiveEffect classes, so every such call arrives here, the companion
 * modules' included, and so does a drop onto a token's sheet.
 *
 * NOT COVERED: a batch made on Foundry's base class by name
 * (`Item.createDocuments([…], {parent})` on the global `Item`), which never
 * reaches the system's class. Seen live: it still fails. Nothing in the
 * system, Inner Tempest, Pillars of Faith or Eldritch Arts makes one
 * (searched at 3.721.1); use the actor's own methods.
 *
 * READ FROM THE CLIENT'S COPY. The server's record is not ours to see, so
 * "holds no change of its own" is read off the token's own delta source. A
 * token whose stored changes exist but are empty is split needlessly, which
 * costs one extra request and changes nothing.
 *
 * `deltaIsBlank` and `rowsToSendAlone` are pure.
 */

const isPlainObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isEmpty = (v) => v === null || v === undefined
  || (Array.isArray(v) && v.length === 0)
  || (isPlainObject(v) && Object.keys(v).length === 0);

/**
 * Does this token-delta source hold no change of its own? Its `_id` is the
 * token's and is not a change.
 *
 * @param {object|null|undefined} deltaSource `tokenDocument.delta._source`
 * @returns {boolean}
 */
export function deltaIsBlank(deltaSource) {
  if (deltaSource === null || deltaSource === undefined) return true;
  if (!isPlainObject(deltaSource)) return false;
  return Object.entries(deltaSource).every(([key, value]) => key === "_id" || isEmpty(value));
}

/** The token document behind an unlinked token's actor, or null for anything else. */
function unlinkedTokenOf(parent) {
  if (!parent || parent.documentName !== "Actor" || parent.isToken !== true) return null;
  return parent.token ?? null;
}

/** Is this parent an unlinked token's actor whose token holds no change of its own? */
export function parentIsFreshToken(parent) {
  const token = unlinkedTokenOf(parent);
  if (!token) return false;
  return deltaIsBlank(token.delta?._source);
}

/**
 * How many rows of a batch go alone before the rest may go together: none
 * for a batch of one or for any parent that is not a fresh token, otherwise
 * every row but the last (the caller stops early, as soon as the token holds
 * a change).
 */
export function rowsToSendAlone(count, fresh) {
  const n = Math.max(0, Math.trunc(Number(count) || 0));
  return fresh && n >= 2 ? n - 1 : 0;
}

/**
 * Run a batch create or delete, one row first where the guard asks.
 *
 * @param {(rows: Array, operation: object) => Promise<Array>} send the class's own `createDocuments` or `deleteDocuments`
 * @param {Array} rows the data, or the ids
 * @param {object} operation the database operation; `parent` is read from it
 * @returns {Promise<Array>} what one call would have returned, in order
 */
export async function sendFirstAlone(send, rows, operation = {}) {
  const parent = operation?.parent ?? null;
  // An empty id list with `deleteAll` is one request, not a batch of rows.
  if (!Array.isArray(rows) || operation?.deleteAll === true
      || !rowsToSendAlone(rows.length, parentIsFreshToken(parent))) return send(rows, operation);
  const done = [];
  let next = 0;
  // ONE AT A TIME while the token still holds nothing: a row a pre-create
  // hook refuses leaves it as it was, and the next row is then the first.
  while (next < rows.length - 1 && parentIsFreshToken(parent)) {
    done.push(...(await send([rows[next]], { ...operation })) ?? []);
    next += 1;
  }
  done.push(...(await send(rows.slice(next), { ...operation })) ?? []);
  return done;
}
