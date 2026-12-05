/**
 * THE GM MOVES FREELY, ASKED (3.721.18, R-0071).
 *
 * Graham, 5 December 2026: "The GM should always be able to freely move an
 * icon", and, asked how, "Ask each time". Found in the live test of 3.721.16:
 * a GM dragging a creature in Ironwall Stance on its own turn was refused,
 * because the core counts a move of a creature on its turn as the creature's
 * own (how the GM runs NPCs, and what charges their AP).
 *
 * So a move by the GM's own hand (a drag, or the keyboard) that a rule would
 * refuse is still refused at once — Foundry's move hooks cannot wait — and the
 * GM is asked whether to move it anyway. "Move anyway" moves the token again,
 * to the same place, marked as a GM placement: the movement hook lets it
 * through untouched (no AP charged, no reaction offered) and so does stasis.
 * A move the system writes itself (forced movement, a teleport) is never
 * asked about. A player's move is refused as before.
 */
const SYSTEM_ID = "trg-prime";

/** The methods by which the GM's own hand moves a token. */
const GM_HAND_METHODS = Object.freeze(["dragging", "keyboard"]);

/** Is this the GM's own hand moving a token, which the GM may then be asked to override? */
export function gmMayBeAsked(user, method) {
  return Boolean(user?.isGM) && GM_HAND_METHODS.includes(String(method ?? ""));
}

/**
 * The method of this token's move in an update's options. Foundry V14 resolves it into
 * `options._movement[tokenId].method` (the same operation the move hook sees); the
 * instruction's own `options.movement[tokenId].method` and a `move` call's
 * `options.method` are read after it (3.721.19, R-0072; found live: a drag's method
 * was not in `options.movement`).
 */
export function updateMoveMethod(options, tokenId) {
  return String(options?._movement?.[tokenId]?.method ?? options?.movement?.[tokenId]?.method ?? options?.method ?? "");
}

/** Where a refused move was going, as a waypoint `move` accepts (or null). */
export function moveDestination(destination) {
  if (!destination || !Number.isFinite(Number(destination.x)) || !Number.isFinite(Number(destination.y))) return null;
  const point = { x: Number(destination.x), y: Number(destination.y) };
  for (const key of ["elevation", "width", "height", "depth", "shape", "level", "action"]) {
    if (destination[key] !== undefined && destination[key] !== null) point[key] = destination[key];
  }
  return point;
}

/** The dialog's words. */
export function moveAnywayText(name, reason) {
  const who = String(name ?? "").trim() || "This token";
  const why = String(reason ?? "").trim().replace(/\.+$/, "");
  return `${why ? `${why}. ` : ""}As GM you may move ${who} anyway: it is placed there, with no AP charged and no reaction offered.`;
}

// The tokens being moved again as a GM placement, for the length of that move.
const OVERRIDDEN = new Set();

/** Is this token being moved as a GM placement ("Move anyway")? */
export function gmMoveOverridden(tokenDocument) {
  return Boolean(tokenDocument?.id) && OVERRIDDEN.has(tokenDocument.id);
}

// One question per token at a time: a drag refused twice in quick succession asks once.
const ASKING = new Set();

/**
 * Ask the GM whether to move a refused token anyway, and do so if they say yes.
 * @returns {Promise<boolean>} whether it was moved
 */
export async function askGmToMoveAnyway(tokenDocument, destination, reason) {
  const id = tokenDocument?.id;
  const point = moveDestination(destination);
  if (!id || !point || ASKING.has(id)) return false;
  ASKING.add(id);
  try {
    const escape = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" })[c]);
    const yes = await foundry.applications.api.DialogV2.confirm({
      window: { title: "Move anyway?" },
      content: `<p>${escape(moveAnywayText(tokenDocument.name, reason))}</p>`,
      yes: { label: "Move anyway", icon: "fa-solid fa-arrows-up-down-left-right" },
      no: { label: "Cancel" },
      rejectClose: false
    }).catch(() => false);
    if (!yes) return false;
    OVERRIDDEN.add(id);
    try {
      await tokenDocument.move([point], { method: "api", constrainOptions: { ignoreWalls: true, ignoreCost: true } });
    } finally {
      OVERRIDDEN.delete(id);
    }
    return true;
  } catch (err) {
    console.warn(`${SYSTEM_ID} | GM move anyway`, err);
    return false;
  } finally {
    ASKING.delete(id);
  }
}

/**
 * Run a synchronous move gate for the GM's own move, catching the refusal it
 * would have warned with. A refused move asks the GM; an allowed one says
 * what it caught (nothing, in practice) as it would have.
 * @param {() => boolean} gate
 * @param {(reason: string) => void} onRefused
 */
export function gmAskingGate(gate, onRefused) {
  const notifications = globalThis.ui?.notifications;
  const caught = [];
  const warn = notifications?.warn;
  if (notifications && typeof warn === "function") notifications.warn = (message, ...rest) => { caught.push([message, rest]); };
  let allowed;
  try {
    allowed = gate();
  } finally {
    if (notifications && typeof warn === "function") notifications.warn = warn;
  }
  if (allowed === false && caught.length) {
    onRefused(String(caught.at(-1)[0] ?? ""));
  } else if (notifications && typeof warn === "function") {
    for (const [message, rest] of caught) warn.call(notifications, message, ...rest);
  }
  return allowed;
}
