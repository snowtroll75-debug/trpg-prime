/**
 * A DECLARED MOUNTED AP POOL (3.721.16; Echoes of Steel's Ride Like the Wind,
 * seam D51, approved by Graham on 4 December 2026: "Go ahead").
 *
 *   "You and your mount may use 4 AP during the round but either one of you
 *    may use no more than 3 AP."
 *
 * Page 200's rule is one pool, the lower of the two creatures' AP
 * (`sharedActionPoints`). A rider or a mount carrying
 *
 *   flags.trg-prime.mountedActionPoints = { pool: 4, perCreature: 3, label }
 *
 * on an applied effect or an active ability gives the pair that pool instead,
 * with neither half spending more than `perCreature` of it in a round. The
 * largest pool declared holds (its own cap with it). What each half has spent
 * this round is kept on that half, keyed by the combat and round.
 *
 * Pure; the workflow (mounted-workflow.mjs, action-points-workflow.mjs) reads
 * and writes.
 */
const SYSTEM_ID = "trg-prime";
const MOUNTED_AP_FLAG = "mountedActionPoints";
/** The per-creature record of AP spent from a declared pool this round. */
export const MOUNTED_AP_SPENT_FLAG = "mountedApSpent";

const whole = (v) => Math.max(0, Math.trunc(Number(v) || 0));

/** The declaration among these carriers, or null: the largest pool holds. */
export function declaredMountedActionPoints(carriers = []) {
  let best = null;
  for (const c of Array.from(carriers ?? [])) {
    if (!c || c.disabled) continue;
    if (c.type === "ability" && c.system?.active === false) continue;
    const raw = c.flags?.[SYSTEM_ID]?.[MOUNTED_AP_FLAG];
    if (!raw || typeof raw !== "object") continue;
    const pool = whole(raw.pool);
    if (!pool) continue;
    const perCreature = Math.min(pool, whole(raw.perCreature) || pool);
    const label = String(raw.label ?? c.name ?? "").trim() || "Mounted";
    if (!best || pool > best.pool) best = { pool, perCreature, label };
  }
  return best;
}

/** The declaration of either half of the pair (the rider's or the mount's), or null. */
export function pairMountedActionPoints(riderCarriers = [], mountCarriers = []) {
  const a = declaredMountedActionPoints(riderCarriers);
  const b = declaredMountedActionPoints(mountCarriers);
  if (!a) return b;
  if (!b) return a;
  return b.pool > a.pool ? b : a;
}

/** What this half has spent of the pool in this round. */
export function mountedApUsedThisRound(record, { combatId = null, round = null } = {}) {
  if (!record || typeof record !== "object") return 0;
  if (String(record.combatId ?? "") !== String(combatId ?? "") || Number(record.round) !== Number(round)) return 0;
  return whole(record.value);
}

/** The record after spending `amount` more in this round. */
export function nextMountedApRecord(record, amount, { combatId = null, round = null } = {}) {
  return { combatId: combatId ?? null, round: round ?? null, value: mountedApUsedThisRound(record, { combatId, round }) + whole(amount) };
}

/**
 * What this half may still draw from the pool: the pool, but no more than its
 * own cap less what it has spent this round.
 */
export function mountedApAvailable(poolValue, rule, usedThisRound = 0) {
  const pool = whole(poolValue);
  if (!rule) return pool;
  return Math.min(pool, Math.max(0, whole(rule.perCreature) - whole(usedThisRound)));
}

/**
 * THE POOL ABOVE A HALF'S OWN MAXIMUM (3.721.17; R-0070, found in the 3.721.16
 * live test). A declared pool of 4 written to two creatures of 3 AP was
 * clamped back to 3 when each actor was prepared, so the fourth point was
 * lost. The turn start's sync now records, on each half, how far the pool
 * stands above that half's maximum, for this combat and round:
 *
 *   flags.trg-prime.mountedApAllowance = { combatId, round, value }
 *
 * and the clamp lets the AP stand that far above the maximum, as Time Stop's
 * `apOverflow` does. A record from another round or combat allows nothing.
 */
export const MOUNTED_AP_ALLOWANCE_FLAG = "mountedApAllowance";

/** The allowance record for a half whose maximum is `max`, holding `pool`. */
export function mountedApAllowanceRecord(pool, max, { combatId = null, round = null } = {}) {
  return { combatId: combatId ?? null, round: round ?? null, value: Math.max(0, whole(pool) - whole(max)) };
}

/** What a recorded allowance lets the AP stand above the maximum, in this combat and round. */
export function mountedApAllowanceNow(record, { combatId = null, round = null } = {}) {
  if (!record || typeof record !== "object") return 0;
  if (String(record.combatId ?? "") !== String(combatId) || Number(record.round) !== Number(round)) return 0;
  return whole(record.value);
}
